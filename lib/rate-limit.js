const clients = new Map();
let requestCounter = 0;

export function checkRateLimit(key, options = {}) {
  const max = Number(options.max || 12);
  const windowMs = Number(options.windowMs || 60_000);
  const now = Date.now();
  const existing = clients.get(key);

  requestCounter += 1;
  if (requestCounter % 100 === 0) {
    for (const [clientKey, value] of clients) {
      if (value.resetAt <= now) clients.delete(clientKey);
    }
  }

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    clients.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: max - 1, resetAt };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= max,
    remaining: Math.max(0, max - existing.count),
    resetAt: existing.resetAt
  };
}
