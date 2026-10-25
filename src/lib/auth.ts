import { createHmac, randomUUID, randomBytes, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";
import { createSession, revokeSession, sessionIsActive } from "./db/session-store";

const scrypt = promisify(scryptCb);

const SESSION_COOKIE = "ws_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // ~6 months, a shared classroom device

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return secret;
}

function sign(value: string) {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

type SessionClaims = { v: 2; sub: string; jti: string; iat: number; exp: number };

/** Versioned, expiring token. Legacy id-only cookies intentionally require sign-in again. */
export function encodeSession(learnerId: string, now = Date.now(), sessionId = randomUUID()) {
  const iat = Math.floor(now / 1000);
  const claims: SessionClaims = { v: 2, sub: learnerId, jti: sessionId, iat, exp: iat + SESSION_MAX_AGE_SECONDS };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeSessionClaims(token: string, now = Date.now()): SessionClaims | null {
  if (token.length > 4096 || !Number.isFinite(now)) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const payload = token.slice(0, dot);
  const a = Buffer.from(token.slice(dot + 1));
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const seconds = Math.floor(now / 1000);
    if (!claims || claims.v !== 2 || typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 128
      || typeof claims.jti !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(claims.jti)
      || !Number.isSafeInteger(claims.iat) || !Number.isSafeInteger(claims.exp)
      || claims.iat > seconds || claims.exp <= seconds || claims.exp <= claims.iat
      || claims.exp - claims.iat > SESSION_MAX_AGE_SECONDS) return null;
    return claims;
  } catch {
    return null;
  }
}

/** Cryptographic validation only. Requests must also use getSessionLearnerId's revocation check. */
export function decodeSession(token: string, now = Date.now()): string | null {
  return decodeSessionClaims(token, now)?.sub ?? null;
}

export async function setSessionCookie(learnerId: string) {
  const store = await cookies();
  const now = Date.now();
  const id = randomUUID();
  const token = encodeSession(learnerId, now, id);
  const claims = decodeSessionClaims(token, now)!;
  await createSession(id, learnerId, new Date(claims.exp * 1000), new Date(now));
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const claims = token ? decodeSessionClaims(token) : null;
  // Revoke before clearing the browser copy. A failed revoke is not a successful logout.
  if (claims) await revokeSession(claims.jti);
  store.delete(SESSION_COOKIE);
}

/** Fail closed on expiry, deleted/revoked sessions, or an unavailable session store. */
export async function getSessionLearnerId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const now = Date.now();
  const claims = decodeSessionClaims(token, now);
  if (!claims) return null;
  return await sessionIsActive(claims.jti, claims.sub, new Date(now)) ? claims.sub : null;
}

export async function hashPin(pin: string) {
  const salt = randomBytes(16);
  const derived = (await scrypt(pin, salt, 32)) as Buffer;
  return `${salt.toString("base64url")}.${derived.toString("base64url")}`;
}

export async function verifyPin(pin: string, stored: string) {
  const [saltB64, hashB64] = stored.split(".");
  if (!saltB64 || !hashB64) return false;
  const salt = Buffer.from(saltB64, "base64url");
  const expected = Buffer.from(hashB64, "base64url");
  const derived = (await scrypt(pin, salt, 32)) as Buffer;
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
