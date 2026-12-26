import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentIntentRequest, PaymentProviderAdapter, VerifiedPaymentEvent } from "../../domain/systems.ts";

export class SandboxPaymentProvider implements PaymentProviderAdapter {
  constructor(private readonly secret: string) {}

  async createIntent(request: PaymentIntentRequest): Promise<{ providerIntentId: string }> {
    if (!request.playerId || request.amountMinor <= 0n || request.idempotencyKey.length === 0) {
      throw new Error("Invalid sandbox payment intent.");
    }
    return { providerIntentId: `sandbox_${request.playerId}_${request.idempotencyKey}` };
  }

  async verifyWebhook(rawBody: Uint8Array, signature: string): Promise<VerifiedPaymentEvent> {
    if (!this.secret || signature.length === 0) throw new Error("Invalid sandbox webhook.");
    const expected = createHmac("sha256", this.secret).update(rawBody).digest("hex");
    const actual = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expected, "hex");
    if (actual.length !== expectedBuffer.length || !timingSafeEqual(actual, expectedBuffer)) {
      throw new Error("Sandbox webhook signature mismatch.");
    }
    const payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(rawBody)) as unknown;
    if (typeof payload !== "object" || payload === null) throw new Error("Invalid sandbox webhook.");
    const record = payload as Record<string, unknown>;
    if (typeof record["providerEventId"] !== "string" ||
        typeof record["intentId"] !== "string" ||
        !["authorized", "settled", "refunded", "failed"].includes(String(record["status"]))) {
      throw new Error("Invalid sandbox webhook event.");
    }
    return {
      providerEventId: record["providerEventId"],
      intentId: record["intentId"],
      status: record["status"] as VerifiedPaymentEvent["status"],
      occurredAtMs: Date.now(),
    };
  }
}
