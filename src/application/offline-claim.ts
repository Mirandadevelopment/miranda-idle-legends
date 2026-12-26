import { calculateOfflineProgress } from "../domain/offline.ts";
import { seededRandom, seedFromString } from "../domain/random.ts";
import type { Clock, OfflineConfiguration, TransactionManager } from "./ports.ts";

export interface OfflineClaimService {
  claim(playerId: string): Promise<Awaited<ReturnType<typeof calculateOfflineProgress>>>;
}

export class ServerOfflineClaimService implements OfflineClaimService {
  constructor(
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
    private readonly configuration: OfflineConfiguration,
  ) {}

  async claim(playerId: string) {
    const serverNowMs = this.clock.nowMs();
    return this.transactions.transaction(async (transaction) => {
      const cursor = await transaction.lockOfflineCursor(playerId);
      const idempotencyKey = `offline:${playerId}:${cursor.version}`;
      const seed = seedFromString(idempotencyKey);
      const progress = calculateOfflineProgress(
        {
          nowMs: serverNowMs,
          lastServerTickMs: cursor.lastServerTickMs,
          maxOfflineMs: this.configuration.maxOfflineMs,
          rates: this.configuration.rates,
        },
        seededRandom(seed),
      );
      await transaction.commitOfflineClaim(
        playerId,
        cursor.version,
        serverNowMs,
        idempotencyKey,
        seed,
        progress,
      );
      return progress;
    });
  }
}
