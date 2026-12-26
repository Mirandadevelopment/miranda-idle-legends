import { DomainError } from "../domain/errors.ts";
import { resolveFusion, type FusionProbabilities } from "../domain/forge.ts";
import { seededRandom } from "../domain/random.ts";
import type { Clock, FusionReceipt, SecureRandomSeedSource, TransactionManager } from "./ports.ts";

export interface FusionCommand {
  readonly targetInstanceId: string;
  readonly catalystInstanceId: string;
  readonly idempotencyKey: string;
}

export class ForgeService {
  constructor(
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
    private readonly probabilities: FusionProbabilities,
    private readonly randomSeeds: SecureRandomSeedSource,
  ) {}

  async fuse(playerId: string, command: FusionCommand): Promise<FusionReceipt> {
    if (!command.idempotencyKey || command.idempotencyKey.length > 128) {
      throw new DomainError("INVALID_INPUT", "Chave de idempotência inválida.");
    }
    return this.transactions.transaction(async (transaction) => {
      const requestFingerprint = JSON.stringify([command.targetInstanceId, command.catalystInstanceId]);
      await transaction.lockIdempotencyKey(playerId, "forge", command.idempotencyKey);
      const previous = await transaction.findFusionReceipt(playerId, command.idempotencyKey);
      if (previous) {
        if (previous.requestFingerprint !== requestFingerprint) {
          throw new DomainError("CONFLICT", "Chave de idempotência reutilizada com outra receita.");
        }
        return previous;
      }
      const ids = [command.targetInstanceId, command.catalystInstanceId];
      const monsters = await transaction.lockOwnedMonsters(playerId, ids);
      if (monsters.length !== 2) {
        throw new DomainError("NOT_FOUND", "Instâncias de fusão não encontradas para este jogador.");
      }
      const target = monsters.find((monster) => monster.id === command.targetInstanceId);
      const catalyst = monsters.find((monster) => monster.id === command.catalystInstanceId);
      if (!target || !catalyst) throw new DomainError("NOT_FOUND", "Instância da receita ausente.");

      const seed = this.randomSeeds.nextSeed();
      if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
        throw new DomainError("INVALID_INPUT", "A fonte segura retornou uma seed inválida.");
      }
      const result = resolveFusion(target, catalyst, this.probabilities, seededRandom(seed));
      return transaction.commitFusion(
        playerId,
        command.idempotencyKey,
        requestFingerprint,
        seed,
        this.probabilities,
        result,
        this.clock.nowMs(),
      );
    });
  }
}
