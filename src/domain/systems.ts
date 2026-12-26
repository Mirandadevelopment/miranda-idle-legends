import type { CurrencyCode } from "./economy.ts";
import { DomainError } from "./errors.ts";

export type ProfessionId = "engineering" | "alchemy" | "fishing" | "mining";

export interface CraftRecipe {
  readonly id: string;
  readonly profession: ProfessionId;
  readonly requiredLevel: number;
  readonly inputs: Readonly<Record<string, number>>;
  readonly outputs: Readonly<Record<string, number>>;
  readonly equipmentDurability?: number;
}

export type GuildRole = "leader" | "officer" | "member";
export type GuildPermission = "invite" | "kick" | "manage_gvg" | "spend_treasury";

export interface GuildMembership {
  readonly playerId: string;
  readonly guildId: string;
  readonly role: GuildRole;
}

export interface GvgScore {
  readonly guildId: string;
  readonly objectivePoints: number;
  readonly bossDamage: number;
  readonly recordedAtMs: number;
}

export interface PvpCommand {
  readonly matchId: string;
  readonly turn: number;
  readonly action: "move" | "switch" | "use-item";
  readonly payload: Readonly<Record<string, string | number>>;
  readonly sequence: number;
}

export interface PvpTurnLog {
  readonly turn: number;
  readonly playerId: string;
  readonly command: PvpCommand;
  readonly resultHash: string;
}

export interface RotationWindow {
  readonly id: string;
  readonly opensAtMs: number;
  readonly closesAtMs: number;
  readonly accessLevel: number;
}

export interface SeasonalFeatureFlag {
  readonly key: string;
  readonly enabled: boolean;
  readonly startsAtMs: number;
  readonly endsAtMs: number;
  readonly config: Readonly<Record<string, string | number | boolean>>;
}

export interface PaymentIntentRequest {
  readonly playerId: string;
  readonly amountMinor: bigint;
  readonly currency: string;
  readonly idempotencyKey: string;
  readonly requireKyc: boolean;
}

export interface VerifiedPaymentEvent {
  readonly providerEventId: string;
  readonly intentId: string;
  readonly status: "authorized" | "settled" | "refunded" | "failed";
  readonly occurredAtMs: number;
}

export interface PaymentProviderAdapter {
  createIntent(request: PaymentIntentRequest): Promise<{ providerIntentId: string }>;
  verifyWebhook(rawBody: Uint8Array, signature: string): Promise<VerifiedPaymentEvent>;
}

export interface CurrencyAccount {
  readonly playerId: string;
  readonly currency: CurrencyCode;
  readonly balanceMinor: bigint;
}

const ROLE_PERMISSIONS: Readonly<Record<GuildRole, ReadonlySet<GuildPermission>>> = {
  leader: new Set(["invite", "kick", "manage_gvg", "spend_treasury"]),
  officer: new Set(["invite", "kick", "manage_gvg"]),
  member: new Set(),
};

export function guildCan(member: GuildMembership, permission: GuildPermission): boolean {
  return ROLE_PERMISSIONS[member.role].has(permission);
}

export interface ProfessionState {
  readonly level: number;
  readonly xp: number;
}

export interface CraftingState {
  readonly inventory: Readonly<Record<string, number>>;
  readonly profession: ProfessionState;
}

export interface CraftingResult {
  readonly state: CraftingState;
  readonly craftedCount: number;
  readonly professionXpGained: number;
  readonly equipmentDurability: number | null;
}

export function applyCraft(
  state: CraftingState,
  recipe: CraftRecipe,
  quantity: number,
): CraftingResult {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw new DomainError("INVALID_INPUT", "Quantidade de craft deve estar entre 1 e 100.");
  }
  if (!Number.isInteger(state.profession.level) || state.profession.level < 1 || state.profession.level > 100 ||
      !Number.isSafeInteger(state.profession.xp) || state.profession.xp < 0 ||
      !Number.isInteger(recipe.requiredLevel) || recipe.requiredLevel < 1 || recipe.requiredLevel > 100 ||
      state.profession.level < recipe.requiredLevel) {
    throw new DomainError("INVALID_INPUT", "Nível de profissão insuficiente.");
  }
  if (Object.values(state.inventory).some((count) => !Number.isSafeInteger(count) || count < 0)) {
    throw new DomainError("INVALID_INPUT", "Inventário contém quantidade inválida.");
  }
  const inventory: Record<string, number> = { ...state.inventory };
  for (const [itemId, perCraft] of Object.entries(recipe.inputs)) {
    if (!itemId || !Number.isInteger(perCraft) || perCraft <= 0) {
      throw new DomainError("INVALID_INPUT", "Receita contém ingrediente inválido.");
    }
    const required = perCraft * quantity;
    if (!Number.isSafeInteger(required) || (inventory[itemId] ?? 0) < required) {
      throw new DomainError("INSUFFICIENT_FUNDS", `Materiais insuficientes: ${itemId}.`);
    }
    inventory[itemId] = (inventory[itemId] ?? 0) - required;
  }
  for (const [itemId, perCraft] of Object.entries(recipe.outputs)) {
    if (!itemId || !Number.isInteger(perCraft) || perCraft <= 0) {
      throw new DomainError("INVALID_INPUT", "Receita contém produto inválido.");
    }
    const total = (inventory[itemId] ?? 0) + perCraft * quantity;
    if (!Number.isSafeInteger(total)) throw new DomainError("INVALID_INPUT", "Quantidade de produto excede o limite.");
    inventory[itemId] = total;
  }
  const professionXpGained = quantity * 10;
  let professionLevel = state.profession.level;
  let professionXp = state.profession.xp + professionXpGained;
  while (professionLevel < 100 && professionXp >= 100 * professionLevel) {
    professionXp -= 100 * professionLevel;
    professionLevel++;
  }
  return {
    state: {
      inventory,
      profession: {
        level: professionLevel,
        xp: professionXp,
      },
    },
    craftedCount: quantity,
    professionXpGained,
    equipmentDurability: recipe.equipmentDurability ?? null,
  };
}

export function canEnterRotation(
  rotation: RotationWindow,
  playerLevel: number,
  serverNowMs: number,
): boolean {
  return Number.isSafeInteger(serverNowMs) &&
    rotation.opensAtMs <= serverNowMs &&
    serverNowMs < rotation.closesAtMs &&
    playerLevel >= rotation.accessLevel;
}

export function seasonalFlagEnabled(flag: SeasonalFeatureFlag, serverNowMs: number): boolean {
  return flag.enabled && flag.startsAtMs <= serverNowMs && serverNowMs < flag.endsAtMs;
}

export function validatePvpCommand(
  command: PvpCommand,
  expected: { readonly matchId: string; readonly turn: number; readonly nextSequence: number },
): void {
  if (command.matchId !== expected.matchId ||
      command.turn !== expected.turn ||
      command.sequence !== expected.nextSequence ||
      !["move", "switch", "use-item"].includes(command.action)) {
    throw new DomainError("CONFLICT", "Comando PvP fora de sequência ou inválido.");
  }
  if (Object.keys(command.payload).length > 8) {
    throw new DomainError("INVALID_INPUT", "Payload PvP excede o limite.");
  }
}

export function legendaryKeyProgress(current: number, pityThreshold: number, successfulCapture: boolean): number {
  if (!Number.isInteger(current) || current < 0 ||
      !Number.isInteger(pityThreshold) || pityThreshold < 1) {
    throw new DomainError("INVALID_INPUT", "Contador de pity inválido.");
  }
  if (successfulCapture) return 0;
  return Math.min(pityThreshold, current + 1);
}

export function scoreGvgEvent(
  guildId: string,
  objectivePoints: number,
  bossDamage: number,
  recordedAtMs: number,
): GvgScore {
  if (!guildId || !Number.isSafeInteger(objectivePoints) || objectivePoints < 0 ||
      !Number.isSafeInteger(bossDamage) || bossDamage < 0 ||
      !Number.isSafeInteger(recordedAtMs) || recordedAtMs < 0) {
    throw new DomainError("INVALID_INPUT", "Pontuação GvG inválida.");
  }
  return { guildId, objectivePoints, bossDamage, recordedAtMs };
}
