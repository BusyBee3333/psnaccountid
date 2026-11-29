import { isPersistentTokenStoreConfigured } from "../lib/token-store.js";
import { getCanaryStatus } from "../lib/canary-status.js";
export default function handler(_req, res) {
  const durableRefreshConfigured = isPersistentTokenStoreConfigured();
  const canary = getCanaryStatus();
  const ready = durableRefreshConfigured && canary.ok && Date.now() - canary.checkedAt < 26 * 60 * 60 * 1000;

  res.setHeader("Cache-Control", "no-store");
  res.status(ready ? 200 : 503).json({
    status: ready ? "ok" : "degraded",
    durableRefresh: durableRefreshConfigured,
    dailyCanary: Boolean(process.env.PSN_CANARY_USERNAME),
    lastSuccessfulCheck: canary.lastSuccessfulCheck || null,
    service: "psnaccountid-lookup"
  });
}
