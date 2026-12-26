import { DomainError } from "./errors.ts";
import { assertRandomValue, type RandomSource } from "./random.ts";
import type { MonsterInstance } from "./monster.ts";

export type FusionOutcome = "upgrade" | "lateral" | "failure" | "downgrade" | "material-loss";

export interface FusionProbabilities {
  readonly upgrade: number;
  readonly lateral: number;
  readonly failure: number;
  readonly downgrade: number;
  readonly materialLoss: number;
  readonly shinyProc: number;
}

export interface FusionResult {
  readonly outcome: FusionOutcome;
  readonly result: MonsterInstance | null;
  readonly consumedInstanceIds: readonly string[];
  readonly shinyProc: boolean;
}

const OUTCOMES: readonly Exclude<FusionOutcome, "material-loss">[] = [
  "upgrade",
  "lateral",
  "failure",
  "downgrade",
];

function validateProbabilities(probabilities: FusionProbabilities): void {
  const base = [
    probabilities.upgrade,
    probabilities.lateral,
    probabilities.failure,
    probabilities.downgrade,
    probabilities.materialLoss,
  ];
  if (base.some((value) => !Number.isFinite(value) || value < 0) ||
      Math.abs(base.reduce((sum, value) => sum + value, 0) - 1) > 1e-9 ||
      !Number.isFinite(probabilities.shinyProc) || probabilities.shinyProc < 0 || probabilities.shinyProc > 1) {
    throw new DomainError("INVALID_INPUT", "Tabela de probabilidades da forja inválida.");
  }
}

export function resolveFusion(
  target: MonsterInstance,
  catalyst: MonsterInstance,
  probabilities: FusionProbabilities,
  random: RandomSource,
): FusionResult {
  validateProbabilities(probabilities);
  if (target.id === catalyst.id) throw new DomainError("INVALID_INPUT", "A receita exige duas instâncias distintas.");
  if (target.ownerId !== catalyst.ownerId) throw new DomainError("FORBIDDEN", "As instâncias precisam ter o mesmo dono.");
  if (target.locked || catalyst.locked || !catalyst.tradeable) {
    throw new DomainError("CONFLICT", "Uma das instâncias está bloqueada para fusão.");
  }

  const roll = random();
  assertRandomValue(roll);
  const weighted: readonly [FusionOutcome, number][] = [
    ["upgrade", probabilities.upgrade],
    ["lateral", probabilities.lateral],
    ["failure", probabilities.failure],
    ["downgrade", probabilities.downgrade],
    ["material-loss", probabilities.materialLoss],
  ];
  const totalProbability = weighted.reduce((sum, [, chance]) => sum + chance, 0);
  const normalizedRoll = roll * totalProbability;
  let cumulative = 0;
  let outcome: FusionOutcome = "material-loss";
  for (const [candidate, chance] of weighted) {
    cumulative += chance;
    if (normalizedRoll < cumulative) {
      outcome = candidate;
      break;
    }
  }

  if (outcome === "material-loss") {
    return { outcome, result: null, consumedInstanceIds: [target.id, catalyst.id], shinyProc: false };
  }

  const shinyRoll = random();
  assertRandomValue(shinyRoll);
  const shinyProc = !target.isShiny && shinyRoll < probabilities.shinyProc;
  const stars = outcome === "upgrade"
    ? Math.min(5, target.stars + 1)
    : outcome === "downgrade" ? Math.max(1, target.stars - 1) : target.stars;
  const result: MonsterInstance = {
    ...target,
    stars,
    isShiny: target.isShiny || shinyProc,
    version: target.version + 1,
  };
  return { outcome, result, consumedInstanceIds: [catalyst.id], shinyProc };
}

export function isFusionOutcome(value: string): value is FusionOutcome {
  return (OUTCOMES as readonly string[]).includes(value) || value === "material-loss";
}
