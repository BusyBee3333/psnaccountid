const ONLINE_ID_PATTERN = /^[A-Za-z0-9_-]{3,16}$/;

export function normalizeOnlineId(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function validateOnlineId(value) {
  const onlineId = normalizeOnlineId(value);

  if (!onlineId) {
    return { ok: false, error: "Enter a PSN Online ID." };
  }

  if (!ONLINE_ID_PATTERN.test(onlineId)) {
    return {
      ok: false,
      error: "Use 3–16 letters, numbers, hyphens, or underscores."
    };
  }

  return { ok: true, onlineId };
}
