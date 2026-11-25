import { query } from "@/lib/server/db";

/**
 * Minimal fixed-window, in-memory rate limiter.
 *
 * Good enough for a single Node instance / local dev. On serverless or
 * multi-instance deployments swap this for a shared store (e.g. Upstash Redis)
 * — the `rateLimit()` signature can stay the same.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  resetAt: number;
};

export function rateLimit(
  key: string,
  { limit = 5, windowMs = 60_000 }: { limit?: number; windowMs?: number } = {},
): RateLimitResult {
  const now = Date.now();

  // Opportunistic cleanup so the map can't grow unbounded.
  if (buckets.size > 5_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    const fresh = { count: 1, resetAt: now + windowMs };
    buckets.set(key, fresh);
    return { success: true, remaining: limit - 1, resetAt: fresh.resetAt };
  }

  bucket.count += 1;
  return {
    success: bucket.count <= limit,
    remaining: Math.max(0, limit - bucket.count),
    resetAt: bucket.resetAt,
  };
}

export function getClientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headers.get("x-real-ip") ?? "unknown";
}

/**
 * Same limit, but the counter lives in the database, so it holds across every server instance
 * (the in-memory one above only counts what a single instance sees). Used for the sensitive,
 * low-volume forms: admin login, contact and job applications. If the database can't be reached,
 * it falls back to the in-memory counter, so a database problem never blocks these forms by itself.
 */
export async function rateLimitShared(
  key: string,
  { limit = 5, windowMs = 60_000 }: { limit?: number; windowMs?: number } = {},
): Promise<RateLimitResult> {
  try {
    const { rows } = await query<{ count: number; reset_at: Date }>(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES ($1, 1, now() + ($2 || ' milliseconds')::interval)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= now() THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= now() THEN EXCLUDED.reset_at ELSE rate_limits.reset_at END
       RETURNING count, reset_at`,
      [key, String(windowMs)],
    );
    // Tidy up expired counters now and then.
    if (Math.random() < 0.02) void query("DELETE FROM rate_limits WHERE reset_at < now() - interval '1 day'").catch(() => undefined);
    const row = rows[0]!;
    return { success: row.count <= limit, remaining: Math.max(0, limit - row.count), resetAt: row.reset_at.getTime() };
  } catch (error) {
    console.error("[rate-limit] Shared counter unavailable; using the in-memory one:", error);
    return rateLimit(key, { limit, windowMs });
  }
}
