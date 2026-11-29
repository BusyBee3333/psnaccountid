const DEFAULT_ORIGINS = [
  "http://127.0.0.1:8795",
  "http://localhost:8795"
];

export function allowedOrigins() {
  const configured = process.env.ALLOWED_ORIGINS
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  return new Set(configured?.length ? configured : DEFAULT_ORIGINS);
}

export function applyCors(req, res) {
  const origin = req.headers.origin;
  const allowed = allowedOrigins();

  if (origin && allowed.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
    return true;
  }

  return false;
}

export function getClientIp(req) {
  if (process.env.TRUST_CLOUDFLARE === "true") {
    // Listener is loopback-only and the dedicated tunnel supplies this header.
    return req.headers["cf-connecting-ip"] || req.socket?.remoteAddress || "unknown";
  }
  const forwarded = req.headers["x-forwarded-for"];
  if (process.env.TRUST_PROXY === "true" && typeof forwarded === "string" && forwarded) {
    return forwarded.split(",")[0].trim();
  }

  return req.socket?.remoteAddress || "unknown";
}

export function parseJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return null;
}

export function sendJson(res, status, payload) {
  res.setHeader("Cache-Control", "no-store");
  res.status(status).json(payload);
}
