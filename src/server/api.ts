import { DomainError } from "../domain/errors.ts";
import type { FusionReceipt } from "../application/ports.ts";
import type { OfflineClaimService } from "../application/offline-claim.ts";
import type { ForgeService } from "../application/forge.ts";
import type { MarketService } from "../application/market.ts";
import { isJsonObject, parseEscrowId, parseFusionCommand, parseIdempotencyKey, parseNewEscrowCommand } from "./dto.ts";

const MAX_REQUEST_BYTES = 8_192;

export interface GameApiDependencies {
  readonly authenticate: (request: Request) => Promise<string | null>;
  readonly offline: OfflineClaimService;
  readonly forge: ForgeService;
  readonly market: MarketService;
}

async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_REQUEST_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let byteLength = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    byteLength += value.byteLength;
    if (byteLength > MAX_REQUEST_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) return null;
    throw error;
  }
  return isJsonObject(parsed) ? parsed : null;
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

function errorResponse(error: DomainError): Response {
  const status = error.code === "NOT_FOUND" ? 404
    : error.code === "FORBIDDEN" ? 403
      : error.code === "CONFLICT" ? 409
        : error.code === "EXPIRED" ? 410
          : error.code === "INSUFFICIENT_FUNDS" ? 422 : 400;
  return json({ error: error.code, message: error.message }, status);
}

export function createGameApi(dependencies: GameApiDependencies) {
  return async (request: Request): Promise<Response> => {
    const playerId = await dependencies.authenticate(request);
    if (!playerId) return json({ error: "UNAUTHENTICATED" }, 401);
    const url = new URL(request.url);

    try {
      if (request.method === "POST" && url.pathname === "/api/v1/idle/claim") {
        // The claim uses the server clock and server-stored cursor; body timestamps are ignored.
        return json(await dependencies.offline.claim(playerId));
      }

      if (request.method === "POST" && url.pathname === "/api/v1/forge/fuse") {
        const body = await readJsonObject(request);
        const command = body ? parseFusionCommand(body) : null;
        if (!command) {
          return json({ error: "INVALID_INPUT" }, 400);
        }
        const receipt: FusionReceipt = await dependencies.forge.fuse(playerId, command);
        return json(receipt);
      }

      if (request.method === "POST" && url.pathname === "/api/v1/market/escrows") {
        const body = await readJsonObject(request);
        const command = body ? parseNewEscrowCommand(body) : null;
        if (!command) {
          return json({ error: "INVALID_INPUT" }, 400);
        }
        const escrow = await dependencies.market.createListing(playerId, command);
        return json({ ...escrow, amountMinor: escrow.amountMinor.toString() }, 201);
      }

      const escrowId = parseEscrowId(url.pathname);
      if (request.method === "POST" && escrowId) {
        const body = await readJsonObject(request);
        const idempotencyKey = body ? parseIdempotencyKey(body) : null;
        if (!idempotencyKey) {
          return json({ error: "INVALID_INPUT" }, 400);
        }
        const receipt = await dependencies.market.purchase(playerId, escrowId, idempotencyKey);
        return json({
          ...receipt,
          settlement: {
            ...receipt.settlement,
            feeMinor: receipt.settlement.feeMinor.toString(),
            postings: receipt.settlement.postings.map((posting) => ({
              ...posting,
              deltaMinor: posting.deltaMinor.toString(),
            })),
            escrow: { ...receipt.settlement.escrow, amountMinor: receipt.settlement.escrow.amountMinor.toString() },
          },
        });
      }

      return json({ error: "NOT_FOUND" }, 404);
    } catch (error) {
      if (error instanceof DomainError) return errorResponse(error);
      throw error;
    }
  };
}
