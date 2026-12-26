import { createHash, randomBytes } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { DomainError } from "../../domain/errors.ts";
import { applyCraft, type CraftRecipe } from "../../domain/systems.ts";
import type { PersistentGameStore } from "../../application/ports.ts";

export class PostgresPersistentStore implements PersistentGameStore {
  constructor(private readonly pool: Pool) {}

  private async withClient<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      try {
        const result = await operation(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    } finally {
      client.release();
    }
  }

  async craft(playerId: string, recipeId: string, quantity: number, idempotencyKey: string):
    Promise<Record<string, unknown>> {
    return this.withClient(async (client) => {
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))",
        [`${playerId}:craft`, idempotencyKey],
      );
      const existing = await client.query(
        `SELECT payload FROM domain_outbox
         WHERE idempotency_key = $1`,
        [`craft:${playerId}:${idempotencyKey}`],
      );
      if (existing.rowCount === 1) return existing.rows[0]!.payload as Record<string, unknown>;

      const recipeResult = await client.query(
        `SELECT id, profession_id, required_level, inputs, outputs, equipment_durability
         FROM crafting_recipes
         WHERE id = $1 AND enabled = TRUE
         ORDER BY version DESC
         LIMIT 1`,
        [recipeId],
      );
      if (recipeResult.rowCount !== 1) throw new DomainError("NOT_FOUND", "Receita não encontrada.");
      const row = recipeResult.rows[0]!;
      const professionResult = await client.query(
        `SELECT level, xp
         FROM profession_progress
         WHERE player_id = $1 AND profession_id = $2`,
        [playerId, row.profession_id],
      );
      if (professionResult.rowCount !== 1) {
        await client.query(
          `INSERT INTO profession_progress (player_id, profession_id, level, xp)
           VALUES ($1, $2, 1, 0)
           ON CONFLICT (player_id, profession_id) DO NOTHING`,
          [playerId, row.profession_id],
        );
      }
      const professionRow = professionResult.rowCount === 1
        ? professionResult.rows[0]!
        : { level: 1, xp: 0 };

      const inventoryResult = await client.query(
        `SELECT item_id, quantity
         FROM player_inventory
         WHERE player_id = $1
         FOR UPDATE`,
        [playerId],
      );
      const inventory: Record<string, number> = {};
      for (const item of inventoryResult.rows) inventory[String(item.item_id)] = Number(item.quantity);

      const recipe: CraftRecipe = {
        id: String(row.id),
        profession: row.profession_id as CraftRecipe["profession"],
        requiredLevel: Number(row.required_level),
        inputs: row.inputs as Record<string, number>,
        outputs: row.outputs as Record<string, number>,
        ...(row.equipment_durability == null ? {} : { equipmentDurability: Number(row.equipment_durability) }),
      };
      const result = applyCraft(
        {
          inventory,
          profession: { level: Number(professionRow.level), xp: Number(professionRow.xp) },
        },
        recipe,
        quantity,
      );
      for (const [itemId, quantityAfter] of Object.entries(result.state.inventory)) {
        await client.query(
          `INSERT INTO player_inventory (player_id, item_id, quantity)
           VALUES ($1, $2, $3)
           ON CONFLICT (player_id, item_id)
           DO UPDATE SET quantity = EXCLUDED.quantity`,
          [playerId, itemId, quantityAfter],
        );
      }
      await client.query(
        `UPDATE profession_progress
         SET level = $1, xp = $2
         WHERE player_id = $3 AND profession_id = $4`,
        [result.state.profession.level, result.state.profession.xp, playerId, row.profession_id],
      );

      const payload = {
        recipeId,
        quantity: result.craftedCount,
        professionXpGained: result.professionXpGained,
        equipmentDurability: result.equipmentDurability,
        professionLevel: result.state.profession.level,
      };
      await client.query(
        `INSERT INTO domain_outbox
         (id, event_type, aggregate_id, idempotency_key, payload, created_at_ms)
         VALUES (gen_random_uuid(), 'profession.craft_completed', $1, $2, $3, $4)
         ON CONFLICT (idempotency_key) DO NOTHING`,
        [playerId, `craft:${playerId}:${idempotencyKey}`, JSON.stringify(payload), Date.now()],
      );
      return payload;
    });
  }

  async guildSignup(playerId: string, guildId: string, eventId: string): Promise<void> {
    await this.withClient(async (client) => {
      const event = await client.query(
        `SELECT status, closes_at_ms
         FROM gvg_events
         WHERE id = $1
         FOR UPDATE`,
        [eventId],
      );
      if (event.rowCount !== 1) throw new DomainError("NOT_FOUND", "Evento GvG não encontrado.");
      const row = event.rows[0]!;
      if (row.status !== "scheduled" && row.status !== "open") {
        throw new DomainError("CONFLICT", "Inscrição GvG encerrada.");
      }
      if (Number(row.closes_at_ms) <= Date.now()) throw new DomainError("EXPIRED", "Evento GvG expirado.");
      const membership = await client.query(
        `SELECT role FROM guild_members
         WHERE guild_id = $1 AND player_id = $2`,
        [guildId, playerId],
      );
      if (membership.rowCount !== 1 || (membership.rows[0]!.role !== "leader" && membership.rows[0]!.role !== "officer")) {
        throw new DomainError("FORBIDDEN", "Apenas líderes ou oficiais podem inscrever a guilda.");
      }
      await client.query(
        `INSERT INTO gvg_signups (event_id, guild_id, signed_up_by, signed_up_at_ms)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (event_id, guild_id) DO NOTHING`,
        [eventId, guildId, playerId, Date.now()],
      );
    });
  }

  async recordGvgScore(guildId: string, eventId: string, objectivePoints: number, bossDamage: number): Promise<void> {
    if (!Number.isSafeInteger(objectivePoints) || objectivePoints < 0 ||
        !Number.isSafeInteger(bossDamage) || bossDamage < 0) {
      throw new DomainError("INVALID_INPUT", "Pontuação GvG inválida.");
    }
    await this.withClient(async (client) => {
      await client.query(
        `INSERT INTO gvg_scores
         (event_id, guild_id, objective_points, boss_damage)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (event_id, guild_id)
         DO UPDATE SET
           objective_points = gvg_scores.objective_points + EXCLUDED.objective_points,
           boss_damage = gvg_scores.boss_damage + EXCLUDED.boss_damage,
           version = gvg_scores.version + 1`,
        [eventId, guildId, objectivePoints, bossDamage],
      );
      await client.query(
        `INSERT INTO domain_outbox
         (id, event_type, aggregate_id, idempotency_key, payload, created_at_ms)
         VALUES (gen_random_uuid(), 'guild.gvg_score_recorded', $1, $2, $3, $4)
         ON CONFLICT (idempotency_key) DO NOTHING`,
        [
          guildId,
          `gvg:${eventId}:${guildId}:${Date.now()}:${objectivePoints}:${bossDamage}`,
          JSON.stringify({ eventId, guildId, objectivePoints, bossDamage }),
          Date.now(),
        ],
      );
    });
  }

  async submitPvpCommand(
    playerId: string,
    matchId: string,
    turn: number,
    sequence: number,
    action: "move" | "switch" | "use-item",
    payload: Readonly<Record<string, string | number>>,
  ): Promise<string> {
    return this.withClient(async (client) => {
      const match = await client.query(
        `SELECT id, status, player_a, player_b, replay, seed
         FROM pvp_matches
         WHERE id = $1
         FOR UPDATE`,
        [matchId],
      );
      if (match.rowCount !== 1) throw new DomainError("NOT_FOUND", "Partida PvP não encontrada.");
      const row = match.rows[0]!;
      if (row.status !== "active") throw new DomainError("CONFLICT", "Partida PvP não está ativa.");
      if (row.player_a !== playerId && row.player_b !== playerId) {
        throw new DomainError("FORBIDDEN", "Jogador não participa da partida.");
      }
      const last = await client.query(
        `SELECT COALESCE(MAX(sequence_number), -1) AS sequence
         FROM pvp_commands
         WHERE match_id = $1 AND player_id = $2 AND turn_number = $3`,
        [matchId, playerId, turn],
      );
      const nextSequence = Number(last.rows[0]!.sequence) + 1;
      if (sequence !== nextSequence) throw new DomainError("CONFLICT", "Comando PvP fora de sequência.");

      const command = { matchId, turn, action, payload, sequence };
      const canonical = JSON.stringify(command);
      const resultHash = createHash("sha256")
        .update(`${row.seed}:${canonical}:${row.replay}`)
        .digest("hex");
      await client.query(
        `INSERT INTO pvp_commands
         (match_id, player_id, turn_number, sequence_number, command, accepted, result_hash)
         VALUES ($1, $2, $3, $4, $5, TRUE, $6)
         ON CONFLICT (match_id, player_id, turn_number, sequence_number) DO NOTHING`,
        [matchId, playerId, turn, sequence, canonical, resultHash],
      );
      await client.query(
        `UPDATE pvp_matches
         SET replay = replay || $1::jsonb
         WHERE id = $2`,
        [JSON.stringify([{ turn, playerId, action, payload, resultHash }]), matchId],
      );
      await client.query(
        `INSERT INTO domain_outbox
         (id, event_type, aggregate_id, idempotency_key, payload, created_at_ms)
         VALUES (gen_random_uuid(), 'pvp.command_accepted', $1, $2, $3, $4)
         ON CONFLICT (idempotency_key) DO NOTHING`,
        [
          matchId,
          `pvp:${matchId}:${playerId}:${turn}:${sequence}`,
          JSON.stringify({ matchId, playerId, turn, sequence, resultHash }),
          Date.now(),
        ],
      );
      return resultHash;
    });
  }

  async enterRotation(playerId: string, rotationId: string): Promise<void> {
    await this.withClient(async (client) => {
      const rotation = await client.query(
        `SELECT opens_at_ms, closes_at_ms, required_level
         FROM rotations
         WHERE id = $1
         FOR UPDATE`,
        [rotationId],
      );
      if (rotation.rowCount !== 1) throw new DomainError("NOT_FOUND", "Rotação não encontrada.");
      const row = rotation.rows[0]!;
      const now = Date.now();
      if (Number(row.opens_at_ms) > now || Number(row.closes_at_ms) <= now) {
        throw new DomainError("EXPIRED", "Rotação fora da janela.");
      }
      const progress = await client.query(
        `SELECT trainer_level
         FROM player_progress
         WHERE player_id = $1
         FOR SHARE`,
        [playerId],
      );
      if (progress.rowCount !== 1 || Number(progress.rows[0]!.trainer_level) < Number(row.required_level)) {
        throw new DomainError("FORBIDDEN", "Nível insuficiente para esta rota.");
      }
      await client.query(
        `INSERT INTO player_rotation_progress
         (player_id, rotation_id, progress_level, access_key_count, legendary_pity)
         VALUES ($1, $2, 0, 1, 0)
         ON CONFLICT (player_id, rotation_id)
         DO UPDATE SET access_key_count = player_rotation_progress.access_key_count + 1,
                       version = player_rotation_progress.version + 1`,
        [playerId, rotationId],
      );
      await client.query(
        `INSERT INTO domain_outbox
         (id, event_type, aggregate_id, idempotency_key, payload, created_at_ms)
         VALUES (gen_random_uuid(), 'rotation.window_changed', $1, $2, $3, $4)
         ON CONFLICT (idempotency_key) DO NOTHING`,
        [rotationId, `rotation:${rotationId}:${playerId}:${now}`, JSON.stringify({ rotationId, status: "opened", playerId }), now],
      );
    });
  }

  async redeemSeasonalCode(playerId: string, code: string, idempotencyKey: string): Promise<void> {
    await this.withClient(async (client) => {
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))",
        [`${playerId}:creator-code`, idempotencyKey],
      );
      const existing = await client.query(
        `SELECT 1 FROM creator_redemptions
         WHERE player_id = $1 OR idempotency_key = $2`,
        [playerId, idempotencyKey],
      );
      if (existing.rowCount === 1) throw new DomainError("CONFLICT", "Código já atribuído ou idempotência reutilizada.");
      const seasonal = await client.query(
        `SELECT code, creator_id, starts_at_ms, ends_at_ms, max_redemptions, enabled
         FROM creator_codes
         WHERE code = $1
         FOR UPDATE`,
        [code],
      );
      if (seasonal.rowCount !== 1) throw new DomainError("NOT_FOUND", "Código não encontrado.");
      const row = seasonal.rows[0]!;
      const now = Date.now();
      if (!row.enabled || Number(row.starts_at_ms) > now || Number(row.ends_at_ms) <= now) {
        throw new DomainError("EXPIRED", "Código inativo ou expirado.");
      }
      if (row.max_redemptions != null) {
        const count = await client.query(
          `SELECT COUNT(*) AS count FROM creator_redemptions WHERE creator_code = $1`,
          [code],
        );
        if (Number(count.rows[0]!.count) >= Number(row.max_redemptions)) {
          throw new DomainError("CONFLICT", "Código esgotado.");
        }
      }
      await client.query(
        `INSERT INTO creator_redemptions
         (id, player_id, creator_code, idempotency_key, attributed_at_ms)
         VALUES (gen_random_uuid(), $1, $2, $3, $4)`,
        [playerId, code, idempotencyKey, now],
      );
    });
  }

  async processPaymentWebhook(
    playerId: string,
    provider: string,
    providerEventId: string,
    intentId: string,
    status: "authorized" | "settled" | "refunded" | "failed",
  ): Promise<void> {
    await this.withClient(async (client) => {
      const existing = await client.query(
        `SELECT 1 FROM payment_webhook_events
         WHERE provider = $1 AND provider_event_id = $2`,
        [provider, providerEventId],
      );
      if (existing.rowCount === 1) return;
      const intent = await client.query(
        `SELECT id, status
         FROM payment_intents
         WHERE id = $1 AND player_id = $2
         FOR UPDATE`,
        [intentId, playerId],
      );
      if (intent.rowCount !== 1) throw new DomainError("NOT_FOUND", "Intent de pagamento não encontrado.");
      await client.query(
        `UPDATE payment_intents
         SET status = $1
         WHERE id = $2`,
        [status, intentId],
      );
      await client.query(
        `INSERT INTO payment_webhook_events
         (provider, provider_event_id, payment_intent_id, signature_verified, received_at_ms, processed_at_ms)
         VALUES ($1, $2, $3, TRUE, $4, $4)`,
        [provider, providerEventId, intentId, Date.now()],
      );
      await client.query(
        `INSERT INTO domain_outbox
         (id, event_type, aggregate_id, idempotency_key, payload, created_at_ms)
         VALUES (gen_random_uuid(), 'payment.webhook_verified', $1, $2, $3, $4)
         ON CONFLICT (idempotency_key) DO NOTHING`,
        [intentId, `payment:${provider}:${providerEventId}`, JSON.stringify({ provider, providerEventId, intentId, status }), Date.now()],
      );
    });
  }
}
