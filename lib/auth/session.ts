/**
 * Stateless admin sessions: `base64url(payload).base64url(HMAC-SHA256)`.
 * Uses only Web Crypto so it runs in both Edge middleware and Node.
 */
export const SESSION_COOKIE = "picode_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

/** sub = admin user id; v = that user's session version (a password reset signs old sessions out). */
export type SessionPayload = { sub: string; v: number; iat: number; exp: number };

const encoder = new TextEncoder();

function b64url(bytes: Uint8Array) {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(input: string) {
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be set to a random string of at least 32 characters.");
  }
  return secret;
}

async function hmacKey() {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createSessionToken(subject: string, version: number) {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = { sub: subject, v: version, iat: now, exp: now + SESSION_TTL_SECONDS };
  const body = b64url(encoder.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(), encoder.encode(body)));
  return `${body}.${b64url(sig)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(),
      fromB64url(sig),
      encoder.encode(body),
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(body))) as SessionPayload;
    if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) return null;
    // Sessions from before database users (no version) are signed out.
    if (typeof payload.sub !== "string" || typeof payload.v !== "number") return null;
    return payload;
  } catch {
    return null;
  }
}
