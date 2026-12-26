import { DomainError } from "../domain/errors.ts";
import type { FusionReceipt } from "../application/ports.ts";
import type { OfflineClaimService } from "../application/offline-claim.ts";
import type { ForgeService } from "../application/forge.ts";
import type { MarketService } from "../application/market.ts";
import type { PersistentGameStore } from "../application/ports.ts";
import { isJsonObject, parseEscrowId, parseFusionCommand, parseIdempotencyKey, parseNewEscrowCommand } from "./dto.ts";

const MAX_REQUEST_BYTES = 8_192;

export interface GameApiDependencies {
  readonly authenticate: (request: Request) => Promise<string | null>;
  readonly offline: OfflineClaimService;
  readonly forge: ForgeService;
  readonly market: MarketService;
  readonly persistent?: PersistentGameStore;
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

      if (dependencies.persistent) {
        if (request.method === "POST" && url.pathname === "/api/v1/crafting/craft") {
          const body = await readJsonObject(request);
          const recipeId = typeof body?.["recipeId"] === "string" ? body["recipeId"] : null;
          const quantity = body?.["quantity"];
          const idempotencyKey = typeof body?.["idempotencyKey"] === "string" ? body["idempotencyKey"] : null;
          if (!recipeId || !idempotencyKey || !Number.isInteger(quantity) ||
              Number(quantity) < 1 || Number(quantity) > 100) {
            return json({ error: "INVALID_INPUT" }, 400);
          }
          return json(await dependencies.persistent.craft(playerId, recipeId, Number(quantity), idempotencyKey));
        }

        const gvgSignup = url.pathname.match(/^\/api\/v1\/guilds\/([a-zA-Z0-9_-]+)\/gvg\/([a-zA-Z0-9_-]+)\/signup$/);
        if (request.method === "POST" && gvgSignup) {
          await dependencies.persistent.guildSignup(playerId, gvgSignup[1]!, gvgSignup[2]!);
          return json({ ok: true }, 201);
        }

        const gvgScore = url.pathname.match(/^\/api\/v1\/guilds\/([a-zA-Z0-9_-]+)\/gvg\/([a-zA-Z0-9_-]+)\/score$/);
        if (request.method === "POST" && gvgScore) {
          const body = await readJsonObject(request);
          const objectivePoints = body?.["objectivePoints"];
          const bossDamage = body?.["bossDamage"];
          if (!Number.isSafeInteger(objectivePoints) || Number(objectivePoints) < 0 ||
              !Number.isSafeInteger(bossDamage) || Number(bossDamage) < 0) {
            return json({ error: "INVALID_INPUT" }, 400);
          }
          await dependencies.persistent.recordGvgScore(gvgScore[1]!, gvgScore[2]!, Number(objectivePoints), Number(bossDamage));
          return json({ ok: true }, 200);
        }

        const pvpCommand = url.pathname.match(/^\/api\/v1\/pvp\/matches\/([a-zA-Z0-9_-]+)\/command$/);
        if (request.method === "POST" && pvpCommand) {
          const body = await readJsonObject(request);
          const turn = body?.["turn"];
          const sequence = body?.["sequence"];
          const action = body?.["action"];
          const payload = body?.["payload"];
          if (!Number.isSafeInteger(turn) || Number(turn) < 0 ||
              !Number.isSafeInteger(sequence) || Number(sequence) < 0 ||
              (action !== "move" && action !== "switch" && action !== "use-item") ||
              typeof payload !== "object" || payload === null || Array.isArray(payload)) {
            return json({ error: "INVALID_INPUT" }, 400);
          }
          const safePayload: Record<string, string | number> = {};
          for (const [key, value] of Object.entries(payload)) {
            if (key.length > 64 || (typeof value !== "string" && typeof value !== "number")) {
              return json({ error: "INVALID_INPUT" }, 400);
            }
            if (typeof value === "number" && !Number.isSafeInteger(value)) {
              return json({ error: "INVALID_INPUT" }, 400);
            }
            safePayload[key] = value;
          }
          const resultHash = await dependencies.persistent.submitPvpCommand(
            playerId,
            pvpCommand[1]!,
            Number(turn),
            Number(sequence),
            action,
            safePayload,
          );
          return json({ resultHash }, 202);
        }

        const rotation = url.pathname.match(/^\/api\/v1\/rotations\/([a-zA-Z0-9_-]+)\/enter$/);
        if (request.method === "POST" && rotation) {
          await dependencies.persistent.enterRotation(playerId, rotation[1]!);
          return json({ ok: true }, 201);
        }

        if (request.method === "POST" && url.pathname === "/api/v1/seasonal/codes/redeem") {
          const body = await readJsonObject(request);
          const code = typeof body?.["code"] === "string" ? body["code"] : null;
          const idempotencyKey = typeof body?.["idempotencyKey"] === "string" ? body["idempotencyKey"] : null;
          if (!code || !idempotencyKey) return json({ error: "INVALID_INPUT" }, 400);
          await dependencies.persistent.redeemSeasonalCode(playerId, code, idempotencyKey);
          return json({ ok: true }, 201);
        }
      }

      return json({ error: "NOT_FOUND" }, 404);
    } catch (error) {
      if (error instanceof DomainError) return errorResponse(error);
      throw error;
    }
  };
}
