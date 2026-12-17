import { NxtStepApiError } from "@nxtstep/api";

interface BucketEntry {
  timestamps: number[];
}

const userBuckets = new Map<string, BucketEntry>();

export function enforceUserRateLimit(
  userId: string,
  options: { maxRequests?: number; windowMs?: number } = {},
) {
  const maxRequests = options.maxRequests ?? 10;
  const windowMs = options.windowMs ?? 5 * 60 * 1000;
  const now = Date.now();
  const cutoff = now - windowMs;

  const entry = userBuckets.get(userId) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => ts > cutoff);

  if (recent.length >= maxRequests) {
    userBuckets.set(userId, { timestamps: recent });
    throw new NxtStepApiError(
      "RATE_LIMITED",
      "You have made too many AI requests recently. Please wait a minute and try again.",
      429,
    );
  }

  recent.push(now);
  userBuckets.set(userId, { timestamps: recent });
}

export function resetRateLimitStore() {
  userBuckets.clear();
}
