import { DomainError } from "../domain/errors.ts";
import { settleEscrow } from "../domain/economy.ts";
import type { Clock, NewEscrowCommand, NewEscrowInput, TransactionManager } from "./ports.ts";
import type { EscrowReceipt } from "./ports.ts";

export class MarketService {
  constructor(
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
  ) {}

  async createListing(playerId: string, input: NewEscrowCommand) {
    if (!input.idempotencyKey || input.idempotencyKey.length > 128) {
      throw new DomainError("INVALID_INPUT", "Chave de idempotência inválida.");
    }
    if (input.amountMinor <= 0n || !Number.isSafeInteger(input.durationMs) || input.durationMs <= 0 ||
        input.durationMs > 30 * 24 * 60 * 60 * 1000 ||
        !Number.isInteger(input.feeBasisPoints) || input.feeBasisPoints < 0 || input.feeBasisPoints > 10_000 ||
        !input.assetId) {
      throw new DomainError("INVALID_INPUT", "Preço ou duração inválidos.");
    }
    return this.transactions.transaction(async (transaction) => {
      await transaction.lockIdempotencyKey(playerId, "market-listing", input.idempotencyKey);
      const previous = await transaction.findEscrowByIdempotencyKey(playerId, input.idempotencyKey);
      const serverNowMs = this.clock.nowMs();
      const requestFingerprint = JSON.stringify([
        input.assetType, input.assetId, input.currency, input.amountMinor.toString(),
        input.feeBasisPoints, input.durationMs,
      ]);
      if (previous) {
        if (previous.requestFingerprint !== requestFingerprint) {
          throw new DomainError("CONFLICT", "Chave de idempotência reutilizada com outro anúncio.");
        }
        return previous;
      }
      return transaction.createEscrow(playerId, { ...input, requestFingerprint }, serverNowMs);
    });
  }

  async purchase(
    buyerId: string,
    escrowId: string,
    idempotencyKey: string,
  ): Promise<EscrowReceipt> {
    if (!idempotencyKey || idempotencyKey.length > 128) {
      throw new DomainError("INVALID_INPUT", "Chave de idempotência inválida.");
    }
    return this.transactions.transaction(async (transaction) => {
      await transaction.lockIdempotencyKey(buyerId, "market-purchase", idempotencyKey);
      const previous = await transaction.findEscrowReceipt(buyerId, idempotencyKey);
      if (previous) {
        if (previous.requestFingerprint !== escrowId) {
          throw new DomainError("CONFLICT", "Chave de idempotência reutilizada em outro escrow.");
        }
        return previous;
      }
      const escrow = await transaction.findEscrowForUpdate(escrowId);
      if (!escrow) throw new DomainError("NOT_FOUND", "Anúncio não encontrado.");
      const settlement = settleEscrow(escrow, buyerId, this.clock.nowMs());
      return transaction.commitEscrowSettlement(
        buyerId,
        idempotencyKey,
        escrowId,
        settlement,
        this.clock.nowMs(),
      );
    });
  }
}
