import { getCachedLookup, setCachedLookup } from "../lib/cache.js";
import {
  applyCors,
  getClientIp,
  parseJsonBody,
  sendJson
} from "../lib/http.js";
import { lookupAccountId } from "../lib/psn.js";
import { checkRateLimit } from "../lib/rate-limit.js";
import { validateOnlineId } from "../lib/validation.js";

const DEFAULT_CACHE_TTL_MS = 86_400_000;
const NOT_FOUND_CACHE_TTL_MS = 300_000;

export default async function handler(req, res) {
  const originAllowed = applyCors(req, res);

  if (req.method === "OPTIONS") {
    if (!originAllowed) return sendJson(res, 403, { error: "Origin not allowed." });
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  if (!originAllowed) {
    return sendJson(res, 403, { error: "Origin not allowed." });
  }

  const limit = checkRateLimit(getClientIp(req), {
    max: process.env.RATE_LIMIT_MAX,
    windowMs: process.env.RATE_LIMIT_WINDOW_MS
  });

  res.setHeader("X-RateLimit-Remaining", String(limit.remaining));
  res.setHeader("X-RateLimit-Reset", String(Math.ceil(limit.resetAt / 1_000)));

  if (!limit.allowed) {
    res.setHeader(
      "Retry-After",
      String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1_000)))
    );
    return sendJson(res, 429, {
      error: "Too many lookups. Please wait a minute and try again."
    });
  }

  const validation = validateOnlineId(parseJsonBody(req)?.username);
  if (!validation.ok) {
    return sendJson(res, 400, { error: validation.error });
  }

  const cacheKey = validation.onlineId.toLowerCase();
  const cached = getCachedLookup(cacheKey);
  if (cached) {
    res.setHeader("X-PSN-Cache", "HIT");
    if (cached.notFound) {
      return sendJson(res, 404, { error: cached.error });
    }
    return sendJson(res, 200, { ...cached, cached: true });
  }

  try {
    const result = await lookupAccountId(validation.onlineId);
    if (!result) {
      const error = `No exact PSN account was found for “${validation.onlineId}”.`;
      setCachedLookup(cacheKey, { notFound: true, error }, NOT_FOUND_CACHE_TTL_MS);
      return sendJson(res, 404, { error });
    }

    const ttlMs = Number(process.env.CACHE_TTL_MS || DEFAULT_CACHE_TTL_MS);
    setCachedLookup(cacheKey, result, ttlMs);
    res.setHeader("X-PSN-Cache", "MISS");
    return sendJson(res, 200, { ...result, cached: false });
  } catch (error) {
    console.error("PSN lookup failed", {
      name: error?.name || "Error",
      message: error?.message || "Unknown lookup failure"
    });

    return sendJson(res, 502, {
      error: "The PlayStation lookup service is temporarily unavailable."
    });
  }
}
