import { DomainError } from "./errors.ts";

export type CurrencyCode = "soft" | "premium";
export type EscrowStatus = "open" | "settled" | "cancelled" | "expired";

export interface MarketEscrow {
  readonly id: string;
  readonly sellerId: string;
  readonly buyerId: string | null;
  readonly assetId: string;
  readonly currency: CurrencyCode;
  readonly amountMinor: bigint;
  readonly feeBasisPoints: number;
  readonly status: EscrowStatus;
  readonly expiresAtMs: number;
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
}

export interface LedgerPosting {
  readonly accountId: string;
  readonly currency: CurrencyCode;
  readonly deltaMinor: bigint;
  readonly referenceId: string;
}

export interface EscrowSettlement {
  readonly escrow: MarketEscrow;
  readonly postings: readonly LedgerPosting[];
  readonly feeMinor: bigint;
}

export function settleEscrow(
  escrow: MarketEscrow,
  buyerId: string,
  nowMs: number,
): EscrowSettlement {
  if (escrow.status !== "open") throw new DomainError("CONFLICT", "Escrow não está aberto.");
  if (!buyerId || buyerId === escrow.sellerId) {
    throw new DomainError("INVALID_INPUT", "O comprador não pode ser o vendedor.");
  }
  if (nowMs >= escrow.expiresAtMs) throw new DomainError("EXPIRED", "Escrow expirado.");
  if (escrow.amountMinor <= 0n || !Number.isInteger(escrow.feeBasisPoints) ||
      escrow.feeBasisPoints < 0 || escrow.feeBasisPoints > 10_000) {
    throw new DomainError("INVALID_INPUT", "Valores de escrow inválidos.");
  }

  const feeMinor = (escrow.amountMinor * BigInt(escrow.feeBasisPoints)) / 10_000n;
  const sellerProceeds = escrow.amountMinor - feeMinor;
  const settledEscrow: MarketEscrow = { ...escrow, buyerId, status: "settled" };
  const postings: LedgerPosting[] = [
    { accountId: buyerId, currency: escrow.currency, deltaMinor: -escrow.amountMinor, referenceId: escrow.id },
    { accountId: escrow.sellerId, currency: escrow.currency, deltaMinor: sellerProceeds, referenceId: escrow.id },
  ];
  if (feeMinor > 0n) {
    postings.push({ accountId: "treasury", currency: escrow.currency, deltaMinor: feeMinor, referenceId: escrow.id });
  }
  return { escrow: settledEscrow, postings, feeMinor };
}
