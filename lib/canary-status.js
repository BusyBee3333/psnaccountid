let status = { ok: false, checkedAt: 0, lastSuccessfulCheck: null };
export function getCanaryStatus() { return { ...status }; }
export function recordCanary(ok) {
  status = { ok, checkedAt: Date.now(), lastSuccessfulCheck: ok ? new Date().toISOString() : status.lastSuccessfulCheck };
}
