import type { FusionCommand } from "../application/forge.ts";
import type { NewEscrowCommand } from "../application/ports.ts";

export type JsonObject = Record<string, unknown>;

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function boundedString(value: unknown, maxLength = 128): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength;
}

export function parseFusionCommand(body: JsonObject): FusionCommand | null {
  if (!boundedString(body["targetInstanceId"]) ||
      !boundedString(body["catalystInstanceId"]) ||
      !boundedString(body["idempotencyKey"])) return null;
  return {
    targetInstanceId: body["targetInstanceId"],
    catalystInstanceId: body["catalystInstanceId"],
    idempotencyKey: body["idempotencyKey"],
  };
}

export function parseNewEscrowCommand(body: JsonObject): NewEscrowCommand | null {
  if (!boundedString(body["assetId"]) ||
      !boundedString(body["idempotencyKey"]) ||
      (body["assetType"] !== "monster" && body["assetType"] !== "item") ||
      typeof body["amountMinor"] !== "string" ||
      !/^[1-9]\d{0,17}$/.test(body["amountMinor"]) ||
      (body["currency"] !== "soft" && body["currency"] !== "premium") ||
      typeof body["feeBasisPoints"] !== "number" ||
      !Number.isInteger(body["feeBasisPoints"]) ||
      typeof body["durationMs"] !== "number" ||
      !Number.isSafeInteger(body["durationMs"])) return null;

  return {
    assetType: body["assetType"],
    assetId: body["assetId"],
    currency: body["currency"],
    amountMinor: BigInt(body["amountMinor"]),
    feeBasisPoints: body["feeBasisPoints"],
    durationMs: body["durationMs"],
    idempotencyKey: body["idempotencyKey"],
  };
}

export function parseIdempotencyKey(body: JsonObject): string | null {
  return boundedString(body["idempotencyKey"]) ? body["idempotencyKey"] : null;
}

export function parseEscrowId(pathname: string): string | null {
  return pathname.match(/^\/api\/v1\/market\/escrows\/([a-zA-Z0-9_-]+)\/purchase$/)?.[1] ?? null;
}
