import { getSupabaseAdmin } from '@/lib/supabase/admin';

interface BucketEntry {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, BucketEntry>();

function checkMemoryRateLimit(
  key: string,
  windowSeconds: number,
  maxRequests: number
): boolean {
  const now = Date.now();
  const existing = memoryBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    memoryBuckets.set(key, {
      count: 1,
      resetAt: now + windowSeconds * 1000,
    });
    // Opportunistic cleanup so long-lived local servers stay lean.
    if (memoryBuckets.size > 2000) {
      for (const [k, v] of memoryBuckets.entries()) {
        if (v.resetAt <= now) memoryBuckets.delete(k);
      }
    }
    return true;
  }

  existing.count += 1;
  return existing.count <= maxRequests;
}

/**
 * Distributed-safe fixed-window rate limiter.
 * Uses the Supabase `check_rate_limit` SQL RPC when Supabase is configured
 * (so limits persist across Vercel serverless invocations), and falls back to
 * an in-memory map during local preview without database credentials.
 */
export async function enforceRateLimit(
  bucketKey: string,
  windowSeconds: number,
  maxRequests: number
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_bucket_key: bucketKey,
      p_window_seconds: windowSeconds,
      p_max_requests: maxRequests,
    });

    if (!error && typeof data === 'boolean') {
      return data;
    }

    // Fail over to in-memory limiter if RPC isn't migrated yet.
    console.warn('[rate-limit] RPC unavailable, falling back to memory:', error?.message);
  }

  return checkMemoryRateLimit(bucketKey, windowSeconds, maxRequests);
}
