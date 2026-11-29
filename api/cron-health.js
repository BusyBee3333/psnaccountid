import { getAuthDiagnostics, lookupAccountId } from "../lib/psn.js";

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const authorization = req.headers.authorization;

  if (!secret || authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: "Unauthorized." });
  }

  const onlineId = process.env.PSN_CANARY_USERNAME?.trim();
  if (!onlineId) {
    return res.status(503).json({ error: "Canary username is not configured." });
  }

  try {
    const result = await lookupAccountId(onlineId);
    if (!result) {
      return res.status(502).json({ error: "Canary lookup did not resolve." });
    }

    const auth = getAuthDiagnostics();
    if (!auth.persistentStoreConfigured || !auth.persistenceHealthy) {
      return res.status(503).json({
        error: "Canary lookup passed but durable authentication is degraded."
      });
    }

    return res.status(200).json({
      status: "ok",
      checkedAt: new Date().toISOString(),
      durableRefresh: true,
      tokenSource: auth.authSource
    });
  } catch (error) {
    console.error("PSN canary failed", {
      name: error?.name || "Error",
      message: error?.message || "Unknown canary failure"
    });
    return res.status(502).json({ error: "Canary lookup failed." });
  }
}
