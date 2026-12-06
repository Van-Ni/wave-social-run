/**
 * Basic sliding-window in-memory rate limiter for MVP.
 * Suitable for serverless cold-start environments without requiring Redis.
 */

interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const store = new Map<string, number[]>();
const MAX_KEYS = 2000;

function pruneExpired(timestamps: number[], windowStart: number): number[] {
  return timestamps.filter((ts) => ts > windowStart);
}

function cleanupStoreIfNeeded(now: number, maxWindowMs: number): void {
  if (store.size <= MAX_KEYS) return;
  const cutoff = now - maxWindowMs;
  for (const [key, list] of store.entries()) {
    const kept = pruneExpired(list, cutoff);
    if (kept.length === 0) {
      store.delete(key);
    } else {
      store.set(key, kept);
    }
  }
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  now = Date.now(),
): RateLimitResult {
  const windowStart = now - config.windowMs;
  const existing = pruneExpired(store.get(key) ?? [], windowStart);
  if (existing.length === 0) {
    store.delete(key);
  } else {
    store.set(key, existing);
  }

  if (existing.length >= config.limit) {
    const oldest = existing[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + config.windowMs - now) / 1000),
    );
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, config.limit - existing.length),
    retryAfterSeconds: 0,
  };
}

export function recordRateLimitHit(
  key: string,
  config: RateLimitConfig,
  now = Date.now(),
): RateLimitResult {
  cleanupStoreIfNeeded(now, config.windowMs);
  const windowStart = now - config.windowMs;
  const existing = pruneExpired(store.get(key) ?? [], windowStart);
  existing.push(now);
  store.set(key, existing);

  if (existing.length > config.limit) {
    const oldest = existing[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((oldest + config.windowMs - now) / 1000),
      ),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, config.limit - existing.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitKey(key: string): void {
  store.delete(key);
}

export function clearAllRateLimits(): void {
  store.clear();
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export const LOGIN_RATE_LIMIT: RateLimitConfig = {
  limit: 5,
  windowMs: 15 * 60 * 1000, // 5 failed attempts per 15 minutes
};

export const REGISTER_RATE_LIMIT: RateLimitConfig = {
  limit: 5,
  windowMs: 15 * 60 * 1000, // 5 attempts per 15 minutes
};

export const PUBLIC_REGISTRATION_RATE_LIMIT: RateLimitConfig = {
  limit: 10,
  windowMs: 15 * 60 * 1000, // 10 submissions per 15 minutes per IP + event
};

