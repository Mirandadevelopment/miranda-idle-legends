import { createHmac, timingSafeEqual } from "node:crypto";

export interface SessionClaims {
  readonly sub: string;
  readonly exp: number;
}

function base64UrlEncode(value: Uint8Array | string): string {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  return Buffer.from(bytes).toString("base64url");
}

function sign(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken(secret: string, playerId: string, ttlMs: number, nowMs = Date.now()): string {
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET deve ter ao menos 32 caracteres.");
  if (!playerId) throw new Error("playerId inválido.");
  const payload = base64UrlEncode(JSON.stringify({ sub: playerId, exp: nowMs + ttlMs } satisfies SessionClaims));
  return `v1.${payload}.${sign(secret, `v1.${payload}`)}`;
}

export function verifySessionToken(secret: string, token: string, nowMs = Date.now()):
  SessionClaims | null {
  if (!secret || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  const payloadPart = parts[1]!;
  const signaturePart = parts[2]!;
  const expected = sign(secret, `v1.${payloadPart}`);
  const actualBytes = Buffer.from(signaturePart);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null;
  try {
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8")) as unknown;
    if (typeof payload !== "object" || payload === null) return null;
    const sub = (payload as Record<string, unknown>)["sub"];
    const exp = (payload as Record<string, unknown>)["exp"];
    if (typeof sub !== "string" || sub.length === 0 || typeof exp !== "number" ||
        !Number.isSafeInteger(exp) || exp <= nowMs) return null;
    return { sub, exp };
  } catch {
    return null;
  }
}
