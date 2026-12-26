import { DomainError } from "./errors.ts";
import { assertRandomValue, type RandomSource } from "./random.ts";

export interface OfflineRates {
  readonly xpPerHour: number;
  readonly dropsPerHour: Readonly<Record<string, number>>;
  readonly captureAttemptsPerHour: number;
  readonly captureChance: number;
  readonly maxCaptureAttempts: number;
}

export interface OfflineProgressInput {
  readonly nowMs: number;
  readonly lastServerTickMs: number;
  readonly maxOfflineMs: number;
  readonly rates: OfflineRates;
}

export interface OfflineProgress {
  readonly elapsedMs: number;
  readonly capped: boolean;
  readonly xp: number;
  readonly drops: Readonly<Record<string, number>>;
  readonly captureAttempts: number;
  readonly captures: number;
  readonly logs: readonly string[];
}

function assertRate(rate: number, name: string): void {
  if (!Number.isFinite(rate) || rate < 0) {
    throw new DomainError("INVALID_INPUT", `${name} deve ser um número não negativo.`);
  }
}

function rollExpectedCount(expected: number, random: RandomSource): number {
  const whole = Math.floor(expected);
  const fraction = expected - whole;
  const roll = random();
  assertRandomValue(roll);
  return whole + (roll < fraction ? 1 : 0);
}

export function calculateOfflineProgress(
  input: OfflineProgressInput,
  random: RandomSource,
): OfflineProgress {
  const { nowMs, lastServerTickMs, maxOfflineMs, rates } = input;
  if (![nowMs, lastServerTickMs, maxOfflineMs].every(Number.isSafeInteger) || maxOfflineMs < 0) {
    throw new DomainError("INVALID_INPUT", "Timestamp ou limite offline inválido.");
  }
  assertRate(rates.xpPerHour, "XP por hora");
  assertRate(rates.captureAttemptsPerHour, "Tentativas de captura por hora");
  assertRate(rates.maxCaptureAttempts, "Limite de tentativas");
  if (!Number.isInteger(rates.maxCaptureAttempts) || !Number.isFinite(rates.captureChance) ||
      rates.captureChance < 0 || rates.captureChance > 1) {
    throw new DomainError("INVALID_INPUT", "Configuração de captura inválida.");
  }
  Object.entries(rates.dropsPerHour).forEach(([itemId, rate]) => {
    if (!itemId) throw new DomainError("INVALID_INPUT", "ID de drop vazio.");
    assertRate(rate, `Drop ${itemId}`);
  });

  const rawElapsedMs = Math.max(0, nowMs - lastServerTickMs);
  const elapsedMs = Math.min(rawElapsedMs, maxOfflineMs);
  const hours = elapsedMs / 3_600_000;
  const xp = Math.floor(hours * rates.xpPerHour);
  const drops = Object.create(null) as Record<string, number>;
  for (const [itemId, rate] of Object.entries(rates.dropsPerHour)) {
    drops[itemId] = rollExpectedCount(hours * rate, random);
  }

  const captureAttempts = Math.min(
    rates.maxCaptureAttempts,
    rollExpectedCount(hours * rates.captureAttemptsPerHour, random),
  );
  let captures = 0;
  for (let index = 0; index < captureAttempts; index++) {
    const roll = random();
    assertRandomValue(roll);
    if (roll < rates.captureChance) captures++;
  }

  return {
    elapsedMs,
    capped: rawElapsedMs > elapsedMs,
    xp,
    drops,
    captureAttempts,
    captures,
    logs: [
      `offline_ms=${elapsedMs}`,
      `xp=${xp}`,
      `drops=${JSON.stringify(drops)}`,
      `captures=${captures}/${captureAttempts}`,
    ],
  };
}
