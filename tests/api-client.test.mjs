import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("browser API client exposes authenticated endpoints and propagates API errors", async () => {
  const source = await readFile(new URL("../src/client/api-client.js", import.meta.url), "utf8");
  const module = await import("data:text/javascript," + encodeURIComponent(source));
  const factory = globalThis.GameApiClient;
  assert.equal(typeof factory, "function");

  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (String(url).endsWith("/health")) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ error: "FORBIDDEN", message: "Negado" }), { status: 403 });
  };
  const client = new factory("https://api.example/", () => "token-1");
  assert.deepEqual(await client.health(), { ok: true });
  assert.equal(calls[0].options.headers.get("authorization"), "Bearer token-1");
  await assert.rejects(client.claimOfflineProgress(), (error) =>
    error.status === 403 && error.code === "FORBIDDEN");
  assert.throws(() => new factory("http://api.example", () => ""), /HTTPS/);
  assert.doesNotThrow(() => new factory("http://localhost:3000", () => ""));
});
