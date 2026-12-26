import type { Pool, PoolClient } from "pg";
import { DomainError } from "../../domain/errors.ts";
import type { MarketEscrow, EscrowSettlement } from "../../domain/economy.ts";
import type { MonsterInstance, Nature, MegaState } from "../../domain/monster.ts";
import type { FusionProbabilities, FusionResult } from "../../domain/forge.ts";
import type { OfflineProgress } from "../../domain/offline.ts";
import type {
  EscrowReceipt,
  FusionReceipt,
  GameTransaction,
  NewEscrowInput,
  OfflineCursor,
  TransactionManager,
} from "../../application/ports.ts";

interface MonsterRow {
  id: string;
  owner_id: string;
  species_id: string;
  level: number;
  stars: number;
  ivs: Record<string, number>;
  nature: Nature;
  is_shiny: boolean;
  mega_state: MegaState | null;
  locked: boolean;
  tradeable: boolean;
  version: number;
}

function monsterFromRow(row: MonsterRow): MonsterInstance {
  const ivs = row.ivs as unknown as MonsterInstance["ivs"];
  return {
    id: row.id,
    ownerId: row.owner_id,
    speciesId: row.species_id,
    level: row.level,
    stars: row.stars,
    ivs,
    nature: row.nature,
    isShiny: row.is_shiny,
    megaState: row.mega_state,
    locked: row.locked,
    tradeable: row.tradeable,
    version: row.version,
  };
}

function escrowFromRow(row: Record<string, unknown>): MarketEscrow {
  return {
    id: String(row["id"]),
    sellerId: String(row["seller_id"]),
    buyerId: row["buyer_id"] == null ? null : String(row["buyer_id"]),
    assetId: String(row["asset_id"]),
    currency: row["currency"] === "premium" ? "premium" : "soft",
    amountMinor: BigInt(String(row["amount_minor"])),
    feeBasisPoints: Number(row["fee_basis_points"]),
    status: row["status"] as MarketEscrow["status"],
    expiresAtMs: Number(row["expires_at_ms"]),
    idempotencyKey: String(row["idempotency_key"]),
    requestFingerprint: String(row["request_fingerprint"]),
  };
}

export class PostgresGameTransaction implements GameTransaction {
  constructor(private readonly client: PoolClient) {}

  async lockIdempotencyKey(playerId: string, scope: string, idempotencyKey: string): Promise<void> {
    await this.client.query(
      "SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))",
      [`${playerId}:${scope}`, idempotencyKey],
    );
  }

  async lockOfflineCursor(playerId: string): Promise<OfflineCursor> {
    const result = await this.client.query(
      `SELECT last_server_tick_ms, offline_version
       FROM player_progress
       WHERE player_id = $1
       FOR UPDATE`,
      [playerId],
    );
    if (result.rowCount !== 1) throw new DomainError("NOT_FOUND", "Progresso do jogador não encontrado.");
    const row = result.rows[0]!;
    return {
      lastServerTickMs: Number(row.last_server_tick_ms),
      version: Number(row.offline_version),
    };
  }

  async commitOfflineClaim(
    playerId: string,
    expectedVersion: number,
    serverNowMs: number,
    idempotencyKey: string,
    seed: number,
    progress: OfflineProgress,
  ): Promise<void> {
    await this.client.query(
      `UPDATE player_progress
       SET last_server_tick_ms = $1,
           offline_version = offline_version + 1
       WHERE player_id = $2 AND offline_version = $3`,
      [serverNowMs, playerId, expectedVersion],
    );
    await this.client.query(
      `INSERT INTO offline_claims
       (player_id, idempotency_key, cursor_version, started_at_ms, completed_at_ms, elapsed_ms, seed, summary, created_at_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (player_id, idempotency_key) DO NOTHING`,
      [
        playerId,
        idempotencyKey,
        expectedVersion,
        serverNowMs - progress.elapsedMs,
        serverNowMs,
        progress.elapsedMs,
        seed,
        JSON.stringify(progress),
        serverNowMs,
      ],
    );
  }

  async findFusionReceipt(playerId: string, idempotencyKey: string): Promise<FusionReceipt | null> {
    const result = await this.client.query(
      `SELECT idempotency_key, request_fingerprint, result_snapshot, created_at_ms
       FROM forge_audits
       WHERE player_id = $1 AND idempotency_key = $2`,
      [playerId, idempotencyKey],
    );
    if (result.rowCount !== 1) return null;
    const row = result.rows[0]!;
    const snapshot = row.result_snapshot as FusionResult | null;
    if (!snapshot) {
      return {
        idempotencyKey: String(row.idempotency_key),
        requestFingerprint: String(row.request_fingerprint),
        result: { outcome: "material-loss", result: null, consumedInstanceIds: [], shinyProc: false },
        createdAtMs: Number(row.created_at_ms),
      };
    }
    return {
      idempotencyKey: String(row.idempotency_key),
      requestFingerprint: String(row.request_fingerprint),
      result: snapshot,
      createdAtMs: Number(row.created_at_ms),
    };
  }

  async lockOwnedMonsters(playerId: string, instanceIds: readonly string[]): Promise<readonly MonsterInstance[]> {
    if (instanceIds.length !== 2) return [];
    const result = await this.client.query(
      `SELECT id, owner_id, species_id, level, stars, ivs, nature, is_shiny,
              mega_state, locked, tradeable, version
       FROM monster_instances
       WHERE owner_id = $1 AND id = ANY($2::uuid[])
       FOR UPDATE`,
      [playerId, instanceIds],
    );
    return result.rows.map((row) => monsterFromRow(row as MonsterRow));
  }

  async commitFusion(
    playerId: string,
    idempotencyKey: string,
    requestFingerprint: string,
    seed: number,
    probabilities: FusionProbabilities,
    result: FusionResult,
    serverNowMs: number,
  ): Promise<FusionReceipt> {
    const targetId = JSON.parse(requestFingerprint) as readonly string[];
    await this.client.query(
      `INSERT INTO forge_audits
       (id, player_id, idempotency_key, target_instance_id, catalyst_instance_id,
        random_seed, request_fingerprint, probability_table, outcome, result_snapshot, created_at_ms)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        playerId,
        idempotencyKey,
        targetId[0],
        targetId[1],
        seed,
        requestFingerprint,
        JSON.stringify(probabilities),
        result.outcome,
        JSON.stringify(result),
        serverNowMs,
      ],
    );
    if (result.result) {
      await this.client.query(
        `UPDATE monster_instances
         SET stars = $1, is_shiny = $2, version = version + 1, updated_at_ms = $3
         WHERE id = $4 AND owner_id = $5`,
        [result.result.stars, result.result.isShiny, serverNowMs, result.result.id, playerId],
      );
    }
    await this.client.query(
      `DELETE FROM monster_instances
       WHERE owner_id = $1 AND id = ANY($2::uuid[])`,
      [playerId, result.consumedInstanceIds],
    );
    return {
      idempotencyKey,
      requestFingerprint,
      result,
      createdAtMs: serverNowMs,
    };
  }

  async findEscrowByIdempotencyKey(playerId: string, idempotencyKey: string): Promise<MarketEscrow | null> {
    const result = await this.client.query(
      `SELECT id, seller_id, buyer_id, asset_id, currency, amount_minor, fee_basis_points,
              status, expires_at_ms, idempotency_key, request_fingerprint
       FROM market_escrows
       WHERE seller_id = $1 AND idempotency_key = $2`,
      [playerId, idempotencyKey],
    );
    return result.rowCount === 1 ? escrowFromRow(result.rows[0]!) : null;
  }

  async createEscrow(playerId: string, input: NewEscrowInput, serverNowMs: number): Promise<MarketEscrow> {
    const idResult = await this.client.query(
      `INSERT INTO market_escrows
       (id, seller_id, asset_type, asset_id, currency, amount_minor, fee_basis_points,
        status, idempotency_key, request_fingerprint, expires_at_ms, created_at_ms)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, 'open', $7, $8, $9, $10)
       RETURNING id, seller_id, buyer_id, asset_id, currency, amount_minor, fee_basis_points,
                 status, expires_at_ms, idempotency_key, request_fingerprint`,
      [
        playerId,
        input.assetType,
        input.assetId,
        input.currency,
        input.amountMinor.toString(),
        input.feeBasisPoints,
        input.idempotencyKey,
        input.requestFingerprint,
        serverNowMs + input.durationMs,
        serverNowMs,
      ],
    );
    const escrow = escrowFromRow(idResult.rows[0]!);
    await this.client.query(
      `INSERT INTO market_asset_reservations
       (asset_type, asset_id, escrow_id, owner_id, created_at_ms)
       VALUES ($1, $2, $3, $4, $5)`,
      [input.assetType, input.assetId, escrow.id, playerId, serverNowMs],
    );
    return escrow;
  }

  async findEscrowForUpdate(escrowId: string): Promise<MarketEscrow | null> {
    const result = await this.client.query(
      `SELECT id, seller_id, buyer_id, asset_id, currency, amount_minor, fee_basis_points,
              status, expires_at_ms, idempotency_key, request_fingerprint
       FROM market_escrows
       WHERE id = $1
       FOR UPDATE`,
      [escrowId],
    );
    return result.rowCount === 1 ? escrowFromRow(result.rows[0]!) : null;
  }

  async findEscrowReceipt(playerId: string, idempotencyKey: string): Promise<EscrowReceipt | null> {
    const result = await this.client.query(
      `SELECT idempotency_key, request_fingerprint, postings, created_at_ms, escrow_id
       FROM escrow_receipts
       WHERE player_id = $1 AND idempotency_key = $2`,
      [playerId, idempotencyKey],
    );
    if (result.rowCount !== 1) return null;
    const row = result.rows[0]!;
    const escrowResult = await this.client.query(
      `SELECT id, seller_id, buyer_id, asset_id, currency, amount_minor, fee_basis_points,
              status, expires_at_ms, idempotency_key, request_fingerprint
       FROM market_escrows
       WHERE id = $1`,
      [row.escrow_id],
    );
    if (escrowResult.rowCount !== 1) throw new DomainError("CONFLICT", "Escrow do recibo não encontrado.");
    const postings = (row.postings as EscrowSettlement["postings"]).map((posting) => ({
      ...posting,
      deltaMinor: BigInt(posting.deltaMinor),
    }));
    const escrow = escrowFromRow(escrowResult.rows[0]!);
    const feeMinor = postings
      .filter((posting) => posting.accountId === "treasury")
      .reduce((sum, posting) => sum + posting.deltaMinor, 0n);
    return {
      idempotencyKey: String(row.idempotency_key),
      requestFingerprint: String(row.request_fingerprint),
      settlement: { escrow, postings, feeMinor },
      createdAtMs: Number(row.created_at_ms),
    };
  }

  async commitEscrowSettlement(
    playerId: string,
    idempotencyKey: string,
    requestFingerprint: string,
    settlement: EscrowSettlement,
    serverNowMs: number,
  ): Promise<EscrowReceipt> {
    await this.client.query(
      `UPDATE market_escrows
       SET buyer_id = $1, status = 'settled', version = version + 1
       WHERE id = $2 AND status = 'open'`,
      [settlement.escrow.buyerId, settlement.escrow.id],
    );
    for (const posting of settlement.postings) {
      await this.client.query(
        `INSERT INTO currency_ledger
         (id, idempotency_key, posting_index, account_id, currency, delta_minor, reference_id, created_at_ms)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (idempotency_key, posting_index) DO NOTHING`,
        [
          idempotencyKey,
          settlement.postings.indexOf(posting),
          posting.accountId,
          posting.currency,
          posting.deltaMinor.toString(),
          posting.referenceId,
          serverNowMs,
        ],
      );
    }
    await this.client.query(
      `INSERT INTO escrow_receipts
       (player_id, idempotency_key, escrow_id, request_fingerprint, postings, created_at_ms)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (player_id, idempotency_key) DO NOTHING`,
      [
        playerId,
        idempotencyKey,
        settlement.escrow.id,
        requestFingerprint,
        JSON.stringify(settlement.postings.map((posting) => ({
          ...posting,
          deltaMinor: posting.deltaMinor.toString(),
        }))),
        serverNowMs,
      ],
    );
    await this.client.query(
      `DELETE FROM market_asset_reservations
       WHERE escrow_id = $1`,
      [settlement.escrow.id],
    );
    return {
      idempotencyKey,
      requestFingerprint,
      settlement,
      createdAtMs: serverNowMs,
    };
  }
}

export class PostgresTransactionManager implements TransactionManager {
  constructor(private readonly pool: Pool) {}

  async transaction<T>(operation: (transaction: GameTransaction) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await operation(new PostgresGameTransaction(client));
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
