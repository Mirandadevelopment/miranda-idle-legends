import { DomainError } from "./errors.ts";

export interface IndividualValues {
  readonly hp: number;
  readonly attack: number;
  readonly defense: number;
  readonly speed: number;
}

export type Nature = "balanced" | "fierce" | "guarded" | "swift" | "vital";

export interface MegaState {
  readonly formId: string;
  readonly expiresAtMs: number;
}

export interface MonsterInstance {
  readonly id: string;
  readonly ownerId: string;
  readonly speciesId: string;
  readonly level: number;
  readonly stars: number;
  readonly ivs: IndividualValues;
  readonly nature: Nature;
  readonly isShiny: boolean;
  readonly megaState: MegaState | null;
  readonly locked: boolean;
  readonly tradeable: boolean;
  readonly version: number;
}

export interface BaseStats {
  readonly hp: number;
  readonly attack: number;
  readonly defense: number;
  readonly speed: number;
}

export interface MonsterStats extends BaseStats {}

const NATURE_MODIFIERS: Readonly<Record<Nature, Readonly<Partial<Record<keyof BaseStats, number>>>>> = {
  balanced: {},
  fierce: { attack: 1.1, defense: 0.9 },
  guarded: { defense: 1.1, speed: 0.9 },
  swift: { speed: 1.1, attack: 0.9 },
  vital: { hp: 1.1, speed: 0.9 },
};

function validateIv(value: number): void {
  if (!Number.isInteger(value) || value < 0 || value > 31) {
    throw new DomainError("INVALID_INPUT", "IV precisa ser um inteiro entre 0 e 31.");
  }
}

export function calculateMonsterStats(
  base: BaseStats,
  monster: Pick<MonsterInstance, "level" | "ivs" | "nature" | "isShiny">,
): MonsterStats {
  if (!Number.isInteger(monster.level) || monster.level < 1 || monster.level > 100) {
    throw new DomainError("INVALID_INPUT", "Nível da criatura inválido.");
  }
  if (Object.values(base).some((value) => !Number.isFinite(value) || value < 0)) {
    throw new DomainError("INVALID_INPUT", "Atributos base inválidos.");
  }
  if (!(monster.nature in NATURE_MODIFIERS)) {
    throw new DomainError("INVALID_INPUT", "Nature inválida.");
  }
  const ivKeys = Object.keys(monster.ivs).sort();
  if (ivKeys.join(",") !== "attack,defense,hp,speed") {
    throw new DomainError("INVALID_INPUT", "A criatura deve ter IVs para os quatro atributos.");
  }
  for (const value of Object.values(monster.ivs)) validateIv(value);

  const modifier = NATURE_MODIFIERS[monster.nature];
  const stat = (key: keyof BaseStats): number => {
    const ivKey = key === "hp" ? "hp" : key;
    const raw = Math.floor(((2 * base[key] + monster.ivs[ivKey]) * monster.level) / 100);
    const flat = key === "hp" ? raw + monster.level + 10 : raw + 5;
    const shinyMultiplier = monster.isShiny ? 1.05 : 1;
    return Math.max(1, Math.floor(flat * (modifier[key] ?? 1) * shinyMultiplier));
  };

  return {
    hp: stat("hp"),
    attack: stat("attack"),
    defense: stat("defense"),
    speed: stat("speed"),
  };
}

export interface EvolutionRule {
  readonly fromSpeciesId: string;
  readonly toSpeciesId: string;
  readonly requiredLevel: number;
}

export function evolveMonster(
  monster: MonsterInstance,
  rule: EvolutionRule,
): MonsterInstance {
  if (!Number.isInteger(rule.requiredLevel) || rule.requiredLevel < 1 || rule.requiredLevel > 100) {
    throw new DomainError("INVALID_INPUT", "Nível requerido para evolução inválido.");
  }
  if (monster.locked) throw new DomainError("CONFLICT", "Criatura bloqueada não pode evoluir.");
  if (monster.speciesId !== rule.fromSpeciesId) {
    throw new DomainError("INVALID_INPUT", "A regra de evolução não corresponde à espécie.");
  }
  if (monster.level < rule.requiredLevel) {
    throw new DomainError("INVALID_INPUT", "Nível insuficiente para evoluir.");
  }
  return {
    ...monster,
    speciesId: rule.toSpeciesId,
    megaState: null,
    version: monster.version + 1,
  };
}

export function activateMega(
  monster: MonsterInstance,
  formId: string,
  nowMs: number,
  durationMs: number,
): MonsterInstance {
  if (monster.locked) throw new DomainError("CONFLICT", "Criatura bloqueada não pode ativar Mega.");
  if (monster.megaState && monster.megaState.expiresAtMs > nowMs) {
    throw new DomainError("CONFLICT", "A criatura já está em estado Mega.");
  }
  if (!formId || !Number.isSafeInteger(nowMs) || !Number.isSafeInteger(durationMs) || durationMs <= 0 ||
      !Number.isSafeInteger(nowMs + durationMs)) {
    throw new DomainError("INVALID_INPUT", "Ativação Mega inválida.");
  }
  return {
    ...monster,
    megaState: { formId, expiresAtMs: nowMs + durationMs },
    version: monster.version + 1,
  };
}

export function expireMega(monster: MonsterInstance, nowMs: number): MonsterInstance {
  if (!monster.megaState || monster.megaState.expiresAtMs > nowMs) return monster;
  return { ...monster, megaState: null, version: monster.version + 1 };
}
