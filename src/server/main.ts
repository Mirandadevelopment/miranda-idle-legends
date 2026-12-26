import http, { type IncomingMessage, type ServerResponse } from "node:http";
import pg from "pg";
import { createGameApi } from "./api.ts";
import { verifySessionToken, createSessionToken } from "./session.ts";
import { PostgresTransactionManager } from "../infrastructure/postgres/postgres-transactions.ts";
import { PostgresPersistentStore } from "../infrastructure/postgres/postgres-persistent-store.ts";
import { ServerOfflineClaimService } from "../../src/application/offline-claim.ts";
import { ForgeService } from "../../src/application/forge.ts";
import { MarketService } from "../../src/application/market.ts";
import { secureRandomSeed } from "../domain/random.ts";

const { Pool } = pg;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

async function readRequest(request: IncomingMessage): Promise<Request> {
  const host = request.headers.host ?? "localhost";
  const protocol = request.socket instanceof Object && "encrypted" in request.socket &&
    Boolean(request.socket["encrypted"]) ? "https" : "http";
  const url = `${protocol}://${host}${request.url ?? "/"}`;
  const method = request.method ?? "GET";
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (Array.isArray(value)) value.forEach((item) => headers.append(name, item));
    else if (value !== undefined) headers.set(name, value);
  }
  if (method === "GET" || method === "HEAD") return new Request(url, { method, headers });
  const chunks: Uint8Array[] = [];
  for await (const chunk of request) chunks.push(typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk);
  return new Request(url, { method, headers, body: Buffer.concat(chunks) });
}

async function sendResponse(response: Response, native: ServerResponse): Promise<void> {
  native.statusCode = response.status;
  response.headers.forEach((value, name) => native.setHeader(name, value));
  const bytes = Buffer.from(await response.arrayBuffer());
  native.end(bytes);
}

async function main(): Promise<void> {
  const databaseUrl = requireEnv("DATABASE_URL");
  const sessionSecret = requireEnv("SESSION_SECRET");
  const port = Number(process.env["PORT"] ?? "8080");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT inválida.");
  if (sessionSecret.length < 32) throw new Error("SESSION_SECRET deve ter ao menos 32 caracteres.");

  const pool = new Pool({
    connectionString: databaseUrl,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
  const transactions = new PostgresTransactionManager(pool);
  const clock = { nowMs: () => Date.now() };
  const offline = new ServerOfflineClaimService(
    transactions,
    clock,
    {
      maxOfflineMs: 8 * 60 * 60 * 1000,
      rates: {
        xpPerHour: 300,
        dropsPerHour: { orb: 2, stone: 0.15 },
        captureAttemptsPerHour: 12,
        captureChance: 0.4,
        maxCaptureAttempts: 96,
      },
    },
  );
  const forge = new ForgeService(
    transactions,
    clock,
    { upgrade: 0.35, lateral: 0.25, failure: 0.20, downgrade: 0.12, materialLoss: 0.08, shinyProc: 0.01 },
    { nextSeed: secureRandomSeed },
  );
  const market = new MarketService(transactions, clock);
  const persistent = new PostgresPersistentStore(pool);
  const api = createGameApi({
    authenticate: async (request) => {
      const authorization = request.headers.get("authorization");
      if (!authorization?.startsWith("Bearer ")) return null;
      return verifySessionToken(sessionSecret, authorization.slice("Bearer ".length))?.sub ?? null;
    },
    offline,
    forge,
    market,
    persistent,
  });

  const server = http.createServer(async (incoming, native) => {
    try {
      const url = new URL(incoming.url ?? "/", `http://${incoming.headers.host ?? "localhost"}`);
      if (incoming.method === "GET" && url.pathname === "/health") {
        await pool.query("SELECT 1");
        native.statusCode = 200;
        native.setHeader("content-type", "application/json");
        native.end(JSON.stringify({ ok: true }));
        return;
      }
      if (incoming.method === "POST" && url.pathname === "/api/v1/session/bootstrap") {
        const bootstrapSecret = process.env["BOOTSTRAP_SECRET"];
        if (!bootstrapSecret || incoming.headers["x-bootstrap-secret"] !== bootstrapSecret) {
          native.statusCode = 403;
          native.end(JSON.stringify({ error: "FORBIDDEN" }));
          return;
        }
        const body = await readRequest(incoming);
        let payload: unknown;
        try { payload = await body.json(); } catch { payload = null; }
        if (typeof payload !== "object" || payload === null ||
            typeof (payload as Record<string, unknown>)["playerId"] !== "string") {
          native.statusCode = 400;
          native.end(JSON.stringify({ error: "INVALID_INPUT" }));
          return;
        }
        const playerId = (payload as Record<string, unknown>)["playerId"] as string;
        await pool.query(
          `INSERT INTO players (id, created_at_ms, status)
           VALUES ($1, $2, 'active')
           ON CONFLICT (id) DO UPDATE SET status = 'active'`,
          [playerId, Date.now()],
        );
        await pool.query(
          `INSERT INTO player_progress
           (player_id, last_server_tick_ms, offline_version, trainer_level, trainer_xp)
           VALUES ($1, $2, 0, 1, 0)
           ON CONFLICT (player_id) DO NOTHING`,
          [playerId, Date.now()],
        );
        await pool.query(
          `INSERT INTO player_inventory (player_id, item_id, quantity)
           VALUES
             ($1, 'herb', 10),
             ($1, 'potion', 0),
             ($1, 'ore', 10)
           ON CONFLICT (player_id, item_id) DO NOTHING`,
          [playerId],
        );
        const token = createSessionToken(sessionSecret, playerId, 24 * 60 * 60 * 1000);
        native.statusCode = 201;
        native.setHeader("content-type", "application/json");
        native.end(JSON.stringify({ accessToken: token, tokenType: "Bearer", expiresInSeconds: 86_400 }));
        return;
      }
      await sendResponse(await api(await readRequest(incoming)), native);
    } catch (error) {
      console.error(error);
      native.statusCode = 500;
      native.setHeader("content-type", "application/json");
      native.end(JSON.stringify({ error: "INTERNAL_ERROR" }));
    }
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`Game API listening on :${port}`);
  });

  const shutdown = async () => {
    server.close();
    await pool.end();
  };
  process.once("SIGTERM", () => void shutdown());
  process.once("SIGINT", () => void shutdown());
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
