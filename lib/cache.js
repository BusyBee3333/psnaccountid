const lookupCache = new Map();

export function getCachedLookup(key) {
  const entry = lookupCache.get(key);
  if (!entry) return null;

  if (entry.expiresAt <= Date.now()) {
    lookupCache.delete(key);
    return null;
  }

  return entry.value;
}

export function setCachedLookup(key, value, ttlMs) {
  if (lookupCache.size > 1_000) {
    const now = Date.now();
    for (const [cacheKey, entry] of lookupCache) {
      if (entry.expiresAt <= now) lookupCache.delete(cacheKey);
    }
  }

  lookupCache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });
}
