import type { OfflineProgress, OfflineRates } from "../domain/offline.ts";
import type { MonsterInstance } from "../domain/monster.ts";
import type { FusionProbabilities, FusionResult } from "../domain/forge.ts";
import type { EscrowSettlement, MarketEscrow } from "../domain/economy.ts";

export interface Clock {
  nowMs(): number;
}

export interface SecureRandomSeedSource {
  nextSeed(): number;
}

export interface OfflineCursor {
  readonly lastServerTickMs: number;
  readonly version: number;
}

export interface FusionReceipt {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly result: FusionResult;
  readonly createdAtMs: number;
}

export interface EscrowReceipt {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly settlement: EscrowSettlement;
  readonly createdAtMs: number;
}

export interface GameTransaction {
  lockIdempotencyKey(playerId: string, scope: string, idempotencyKey: string): Promise<void>;
  lockOfflineCursor(playerId: string): Promise<OfflineCursor>;
  commitOfflineClaim(
    playerId: string,
    expectedVersion: number,
    serverNowMs: number,
    idempotencyKey: string,
    seed: number,
    progress: OfflineProgress,
  ): Promise<void>;

  findFusionReceipt(playerId: string, idempotencyKey: string): Promise<FusionReceipt | null>;
  lockOwnedMonsters(playerId: string, instanceIds: readonly string[]): Promise<readonly MonsterInstance[]>;
  commitFusion(
    playerId: string,
    idempotencyKey: string,
    requestFingerprint: string,
    seed: number,
    probabilities: FusionProbabilities,
    result: FusionResult,
    serverNowMs: number,
  ): Promise<FusionReceipt>;

  findEscrowByIdempotencyKey(playerId: string, idempotencyKey: string): Promise<MarketEscrow | null>;
  createEscrow(playerId: string, input: NewEscrowInput, serverNowMs: number): Promise<MarketEscrow>;
  findEscrowForUpdate(escrowId: string): Promise<MarketEscrow | null>;
  findEscrowReceipt(playerId: string, idempotencyKey: string): Promise<EscrowReceipt | null>;
  commitEscrowSettlement(
    playerId: string,
    idempotencyKey: string,
    requestFingerprint: string,
    settlement: EscrowSettlement,
    serverNowMs: number,
  ): Promise<EscrowReceipt>;
}

export interface TransactionManager {
  transaction<T>(operation: (transaction: GameTransaction) => Promise<T>): Promise<T>;
}

export interface PersistentGameStore {
  craft(playerId: string, recipeId: string, quantity: number, idempotencyKey: string): Promise<Record<string, unknown>>;
  guildSignup(playerId: string, guildId: string, eventId: string): Promise<void>;
  recordGvgScore(guildId: string, eventId: string, objectivePoints: number, bossDamage: number): Promise<void>;
  submitPvpCommand(
    playerId: string,
    matchId: string,
    turn: number,
    sequence: number,
    action: "move" | "switch" | "use-item",
    payload: Readonly<Record<string, string | number>>,
  ): Promise<string>;
  enterRotation(playerId: string, rotationId: string): Promise<void>;
  redeemSeasonalCode(playerId: string, code: string, idempotencyKey: string): Promise<void>;
  processPaymentWebhook(
    playerId: string,
    provider: string,
    providerEventId: string,
    intentId: string,
    status: "authorized" | "settled" | "refunded" | "failed",
  ): Promise<void>;
}

export interface OfflineConfiguration {
  readonly maxOfflineMs: number;
  readonly rates: OfflineRates;
}

export interface NewEscrowInput {
  readonly assetType: "monster" | "item";
  readonly assetId: string;
  readonly currency: "soft" | "premium";
  readonly amountMinor: bigint;
  readonly feeBasisPoints: number;
  readonly durationMs: number;
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
}

export type NewEscrowCommand = Omit<NewEscrowInput, "requestFingerprint">;
