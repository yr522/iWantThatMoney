/** Token bucket: `burst` at once, refilling at `perSec`. */
export class TokenBucket {
  private tokens: number;
  private last: number;

  constructor(private readonly perSec: number, private readonly burst: number, now = Date.now()) {
    this.tokens = burst;
    this.last = now;
  }

  take(now = Date.now()): boolean {
    this.tokens = Math.min(this.burst, this.tokens + (Math.max(0, now - this.last) / 1000) * this.perSec);
    this.last = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }

  isFull(now = Date.now()): boolean {
    return this.tokens + ((now - this.last) / 1000) * this.perSec >= this.burst;
  }
}

/** Buckets per key (IP or account). Single-process only; refilled buckets are dropped to bound memory. */
export class KeyedLimiter {
  private readonly buckets = new Map<string, TokenBucket>();

  constructor(private readonly perSec: number, private readonly burst: number, private readonly maxKeys = 10_000) {}

  take(key: string, now = Date.now()): boolean {
    let bucket = this.buckets.get(key);
    if (!bucket) {
      if (this.buckets.size >= this.maxKeys) {
        for (const [k, b] of this.buckets) if (b.isFull(now)) this.buckets.delete(k);
        if (this.buckets.size >= this.maxKeys) return false;
      }
      this.buckets.set(key, (bucket = new TokenBucket(this.perSec, this.burst, now)));
    }
    return bucket.take(now);
  }
}
