import assert from "node:assert/strict";
import test from "node:test";
import { ServerOfflineClaimService } from "../src/application/offline-claim.ts";
import { settleEscrow } from "../src/domain/economy.ts";
import { DomainError } from "../src/domain/errors.ts";
import { resolveFusion } from "../src/domain/forge.ts";
import { calculateOfflineProgress } from "../src/domain/offline.ts";
import { activateMega, calculateMonsterStats, evolveMonster, expireMega } from "../src/domain/monster.ts";
import { seededRandom } from "../src/domain/random.ts";
import { withPostgresTransaction } from "../src/infrastructure/postgres/transaction.ts";
import { createHmac } from "node:crypto";
import { SandboxPaymentProvider } from "../src/infrastructure/payments/sandbox-provider.ts";
import { createGameApi } from "../src/server/api.ts";
import { createSessionToken, verifySessionToken } from "../src/server/session.ts";
import {
  applyCraft,
  canEnterRotation,
  guildCan,
  legendaryKeyProgress,
  scoreGvgEvent,
  seasonalFlagEnabled,
  validatePvpCommand,
} from "../src/domain/systems.ts";

const rates = {
  xpPerHour: 100,
  dropsPerHour: { orb: 0.5 },
  captureAttemptsPerHour: 2,
  captureChance: 0.5,
  maxCaptureAttempts: 8,
};

function monster(id, overrides = {}) {
  return {
    id,
    ownerId: "player-1",
    speciesId: "verdina",
    level: 10,
    stars: 3,
    ivs: { hp: 20, attack: 20, defense: 20, speed: 20 },
    nature: "balanced",
    isShiny: false,
    megaState: null,
    locked: false,
    tradeable: true,
    version: 1,
    ...overrides,
  };
}

test("offline progression clamps to the server cap and is reproducible from a seed", () => {
  const input = {
    nowMs: 12 * 3_600_000,
    lastServerTickMs: 0,
    maxOfflineMs: 6 * 3_600_000,
    rates,
  };
  const first = calculateOfflineProgress(input, seededRandom(77));
  const second = calculateOfflineProgress(input, seededRandom(77));
  assert.deepEqual(first, second);
  assert.equal(first.elapsedMs, input.maxOfflineMs);
  assert.equal(first.capped, true);
  assert.equal(first.xp, 600);
  assert.equal(first.drops.orb, 3);
  assert.ok(first.captureAttempts <= rates.maxCaptureAttempts);
});

test("future client/server timestamp never grants offline rewards", () => {
  const progress = calculateOfflineProgress({
    nowMs: 1_000,
    lastServerTickMs: 2_000,
    maxOfflineMs: 60_000,
    rates,
  }, seededRandom(2));
  assert.equal(progress.elapsedMs, 0);
  assert.equal(progress.xp, 0);
  assert.equal(progress.captureAttempts, 0);
});

test("offline claim uses the injected server clock and locked server cursor", async () => {
  let committed;
  const transaction = {
    lockOfflineCursor: async () => ({ lastServerTickMs: 1_000, version: 4 }),
    commitOfflineClaim: async (...args) => { committed = args; },
  };
  const service = new ServerOfflineClaimService(
    { transaction: async (operation) => operation(transaction) },
    { nowMs: () => 11_000 },
    { maxOfflineMs: 60_000, rates },
  );
  const result = await service.claim("verified-player");
  assert.equal(result.elapsedMs, 10_000);
  assert.equal(committed[0], "verified-player");
  assert.equal(committed[1], 4);
  assert.equal(committed[2], 11_000);
  assert.equal(committed[3], "offline:verified-player:4");
  assert.equal(typeof committed[4], "number");
});

test("evolution preserves instance identity and Mega expires by server time", () => {
  const original = monster("m-1");
  const evolved = evolveMonster(original, {
    fromSpeciesId: "verdina",
    toSpeciesId: "florivana",
    requiredLevel: 8,
  });
  assert.equal(evolved.id, original.id);
  assert.equal(evolved.speciesId, "florivana");
  assert.equal(evolved.version, 2);
  const mega = activateMega(evolved, "florivana-ascended", 100, 5_000);
  assert.equal(expireMega(mega, 5_099).megaState.formId, "florivana-ascended");
  assert.equal(expireMega(mega, 5_100).megaState, null);
  assert.throws(() => evolveMonster(monster("locked", { locked: true }), {
    fromSpeciesId: "verdina",
    toSpeciesId: "florivana",
    requiredLevel: 1,
  }), DomainError);
});

test("monster stats are deterministic from base stats, IVs, level, nature and shiny", () => {
  const base = { hp: 50, attack: 40, defense: 35, speed: 30 };
  const normal = calculateMonsterStats(base, monster("normal"));
  const shiny = calculateMonsterStats(base, monster("shiny", { isShiny: true, nature: "fierce" }));
  assert.ok(normal.hp > 0 && normal.attack > 0);
  assert.ok(shiny.attack > normal.attack);
  assert.deepEqual(
    normal,
    calculateMonsterStats(base, monster("normal-copy")),
  );
});

test("forge applies a seeded result and records catastrophic material loss explicitly", () => {
  const table = {
    upgrade: 0.4,
    lateral: 0.2,
    failure: 0.2,
    downgrade: 0.1,
    materialLoss: 0.1,
    shinyProc: 0.5,
  };
  const rolls = [0.1, 0.2];
  const upgrade = resolveFusion(monster("target"), monster("catalyst"), table, () => rolls.shift() ?? 0);
  assert.equal(upgrade.outcome, "upgrade");
  assert.equal(upgrade.result.stars, 4);
  assert.equal(upgrade.shinyProc, true);
  assert.deepEqual(upgrade.consumedInstanceIds, ["catalyst"]);

  const loss = resolveFusion(monster("target"), monster("catalyst"), table, () => 0.95);
  assert.equal(loss.outcome, "material-loss");
  assert.equal(loss.result, null);
  assert.deepEqual(loss.consumedInstanceIds, ["target", "catalyst"]);
});

test("escrow settlement uses integer minor units, balanced postings and single transition", () => {
  const escrow = {
    id: "escrow-1",
    sellerId: "seller",
    buyerId: null,
    assetId: "monster-1",
    currency: "soft",
    amountMinor: 101n,
    feeBasisPoints: 333,
    status: "open",
    expiresAtMs: 1_000,
    idempotencyKey: "sell-1",
    requestFingerprint: "monster:monster-1:101",
  };
  const result = settleEscrow(escrow, "buyer", 999);
  assert.equal(result.feeMinor, 3n);
  assert.equal(result.postings.reduce((sum, posting) => sum + posting.deltaMinor, 0n), 0n);
  assert.equal(result.escrow.status, "settled");
  assert.throws(() => settleEscrow(result.escrow, "buyer-2", 999), DomainError);
});

test("crafting consumes recipe materials and grants profession XP atomically", () => {
  const recipe = {
    id: "field-potion",
    profession: "alchemy",
    requiredLevel: 1,
    inputs: { herb: 2 },
    outputs: { potion: 1 },
    equipmentDurability: 50,
  };
  const result = applyCraft({ inventory: { herb: 4, potion: 1 }, profession: { level: 1, xp: 80 } }, recipe, 2);
  assert.deepEqual(result.state.inventory, { herb: 0, potion: 3 });
  assert.deepEqual(result.state.profession, { level: 2, xp: 0 });
  assert.equal(result.equipmentDurability, 50);
  assert.throws(() => applyCraft({ inventory: { herb: 1 }, profession: { level: 1, xp: 0 } }, recipe, 1), DomainError);
});

test("guild permissions, server-timed rotations, seasonal flags, PvP sequence and pity are validated", () => {
  assert.equal(guildCan({ playerId: "p", guildId: "g", role: "officer" }, "manage_gvg"), true);
  assert.equal(guildCan({ playerId: "p", guildId: "g", role: "officer" }, "spend_treasury"), false);
  assert.equal(canEnterRotation({ id: "outland", opensAtMs: 100, closesAtMs: 200, accessLevel: 10 }, 10, 150), true);
  assert.equal(canEnterRotation({ id: "outland", opensAtMs: 100, closesAtMs: 200, accessLevel: 10 }, 9, 150), false);
  assert.equal(seasonalFlagEnabled({ key: "winter", enabled: true, startsAtMs: 100, endsAtMs: 200, config: {} }, 200), false);
  assert.equal(legendaryKeyProgress(4, 5, false), 5);
  assert.equal(legendaryKeyProgress(4, 5, true), 0);
  assert.throws(() => validatePvpCommand(
    { matchId: "m", turn: 2, action: "move", payload: {}, sequence: 4 },
    { matchId: "m", turn: 2, nextSequence: 3 },
  ), DomainError);
  assert.equal(scoreGvgEvent("guild-1", 12, 50, 100).objectivePoints, 12);
});

test("HTTP offline claim ignores client timestamps and binds identity from authentication", async () => {
  let claimedPlayer;
  const api = createGameApi({
    authenticate: async () => "session-player",
    offline: { claim: async (playerId) => {
      claimedPlayer = playerId;
      return { elapsedMs: 0, capped: false, xp: 0, drops: {}, captureAttempts: 0, captures: 0, logs: [] };
    } },
    forge: {},
    market: {},
  });
  const response = await api(new Request("https://game.example/api/v1/idle/claim", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ playerId: "forged-player", nowMs: 9_999_999_999_999 }),
  }));
  assert.equal(response.status, 200);
  assert.equal(claimedPlayer, "session-player");
});

test("HTTP validates escrow DTOs without accepting fractional or numeric-string amounts", async () => {
  const api = createGameApi({
    authenticate: async () => "session-player",
    offline: { claim: async () => { throw new Error("unexpected offline call"); } },
    forge: {},
    market: {},
  });
  const response = await api(new Request("https://game.example/api/v1/market/escrows", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      assetType: "item",
      assetId: "potion",
      currency: "soft",
      amountMinor: 4.5,
      feeBasisPoints: 100,
      durationMs: 60_000,
      idempotencyKey: "list-1",
    }),
  }));
  assert.equal(response.status, 400);
});

test("HTTP rejects oversized request bodies before parsing them", async () => {
  const api = createGameApi({
    authenticate: async () => "session-player",
    offline: { claim: async () => { throw new Error("unexpected offline call"); } },
    forge: {},
    market: {},
  });
  const response = await api(new Request("https://game.example/api/v1/forge/fuse", {
    method: "POST",
    body: "x".repeat(9_000),
  }));
  assert.equal(response.status, 400);
});

test("PostgreSQL transaction wrapper commits success and rolls back errors", async () => {
  const statements = [];
  const pool = {
    connect: async () => ({
      query: async (statement) => { statements.push(statement); return { rows: [], rowCount: 0 }; },
      release: () => statements.push("RELEASE"),
    }),
  };
  const value = await withPostgresTransaction(pool, async () => "committed");
  assert.equal(value, "committed");
  assert.deepEqual(statements, ["BEGIN", "COMMIT", "RELEASE"]);

  statements.length = 0;
  await assert.rejects(withPostgresTransaction(pool, async () => { throw new Error("failure"); }), /failure/);
  assert.deepEqual(statements, ["BEGIN", "ROLLBACK", "RELEASE"]);
});

test("session tokens authenticate only matching signatures before expiration", () => {
  const secret = "unit-test-secret-with-at-least-32-characters";
  const token = createSessionToken(secret, "11111111-1111-4111-8111-111111111111", 60_000, 1_000);
  assert.equal(verifySessionToken(secret, token, 60_000)?.sub, "11111111-1111-4111-8111-111111111111");
  assert.equal(verifySessionToken(secret, token, 61_001), null);
  assert.equal(verifySessionToken(secret + "x", token, 60_000), null);
});

test("persistent API validates crafting and seasonal code commands server-side", async () => {
  let craftingCall = null;
  const persistent = {
    craft: async (...args) => { craftingCall = args; return { crafted: args[2] }; },
  };
  const api = createGameApi({
    authenticate: async () => "player-1",
    offline: {},
    forge: {},
    market: {},
    persistent,
  });
  const response = await api(new Request("https://game.example/api/v1/crafting/craft", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ recipeId: "field-potion", quantity: 2, idempotencyKey: "craft-1" }),
  }));
  assert.equal(response.status, 200);
  assert.equal(craftingCall[0], "player-1");
  assert.equal(craftingCall[1], "field-potion");
  assert.equal(craftingCall[2], 2);

  const invalid = await api(new Request("https://game.example/api/v1/crafting/craft", {
    method: "POST",
    body: JSON.stringify({ recipeId: "field-potion", quantity: 101, idempotencyKey: "craft-2" }),
  }));
  assert.equal(invalid.status, 400);
});

test("sandbox payment webhooks require an exact HMAC signature and valid event shape", async () => {
  const provider = new SandboxPaymentProvider("sandbox-webhook-secret");
  const bytes = new TextEncoder().encode(JSON.stringify({
    providerEventId: "evt_1",
    intentId: "intent_1",
    status: "settled",
  }));
  const signature = createHmac("sha256", "sandbox-webhook-secret").update(bytes).digest("hex");
  const event = await provider.verifyWebhook(bytes, signature);
  assert.equal(event.providerEventId, "evt_1");
  assert.equal(event.intentId, "intent_1");
  assert.equal(event.status, "settled");
  await assert.rejects(provider.verifyWebhook(bytes, "0".repeat(signature.length)), /signature mismatch/i);
});
