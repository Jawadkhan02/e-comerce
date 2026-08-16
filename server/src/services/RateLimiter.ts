import type { Request, Response, NextFunction } from "express";

export interface RateLimiterConfig {
  /** Max requests allowed inside the window. */
  limit?: number;
  /** Window length in milliseconds. */
  windowMs?: number;
  /** Injectable clock for tests. */
  now?: () => number;
  /** Key function — defaults to the client IP. */
  keyBy?: (req: Request) => string;
}

interface Bucket {
  hits: number[];
}

/**
 * RateLimiter — a tiny in-memory sliding-window limiter.
 *
 * Hits are timestamped per key; requests older than `windowMs` are pruned on
 * each call so the window slides with time. When the limit is exceeded a 429
 * is returned with a `Retry-After` header. Intended for auth-style endpoints
 * (login, registration, demo swap) where brute force is the threat.
 *
 * Single-process by design — for a multi-replica deployment back this with a
 * shared store (e.g. Redis) instead.
 */
export class RateLimiter {
  readonly #limit: number;
  readonly #windowMs: number;
  readonly #now: () => number;
  readonly #keyBy: (req: Request) => string;
  readonly #buckets = new Map<string, Bucket>();

  constructor(config: RateLimiterConfig = {}) {
    this.#limit = config.limit ?? 20;
    this.#windowMs = config.windowMs ?? 10 * 60 * 1000;
    this.#now = config.now ?? (() => Date.now());
    this.#keyBy = config.keyBy ?? ((req) => req.ip ?? req.socket.remoteAddress ?? "unknown");
  }

  middleware(): (req: Request, res: Response, next: NextFunction) => void {
    return (req, res, next) => {
      const key = this.#keyBy(req);
      const now = this.#now();
      let bucket = this.#buckets.get(key);
      if (!bucket) {
        bucket = { hits: [] };
        this.#buckets.set(key, bucket);
      }
      bucket.hits = bucket.hits.filter((t) => now - t < this.#windowMs);

      if (bucket.hits.length >= this.#limit) {
        const retryInMs = this.#windowMs - (now - bucket.hits[0]);
        res.setHeader("Retry-After", String(Math.max(1, Math.ceil(retryInMs / 1000))));
        res.status(429).json({ error: "Too many attempts. Please slow down and try again." });
        return;
      }

      bucket.hits.push(now);
      next();
    };
  }

  /** Reset all buckets (used between tests). */
  reset(): void {
    this.#buckets.clear();
  }
}
