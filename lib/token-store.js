import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, rename, chmod } from "node:fs/promises";
import { dirname } from "node:path";

const ENVELOPE_VERSION = 1;
const AUTH_TAG_LENGTH = 16;
const AAD = Buffer.from("psnaccountid-token-state-v1", "utf8");
function getEncryptionSecret() {
  return (
    process.env.PSN_TOKEN_ENCRYPTION_KEY?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    process.env.PSN_NPSSO?.trim()
  );
}

function deriveKey(secret) {
  if (!secret) {
    throw new Error("Token-state encryption is not configured.");
  }

  return createHash("sha256")
    .update("psnaccountid:", "utf8")
    .update(secret, "utf8")
    .digest();
}

function assertTokenState(state) {
  if (
    !state ||
    typeof state.accessToken !== "string" ||
    !Number.isFinite(state.accessTokenExpiresAt) ||
    typeof state.refreshToken !== "string" ||
    !Number.isFinite(state.refreshTokenExpiresAt)
  ) {
    throw new Error("Stored PSN token state is invalid.");
  }

  return state;
}

export function sealTokenState(state, secret = getEncryptionSecret()) {
  assertTokenState(state);

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(secret), iv, {
    authTagLength: AUTH_TAG_LENGTH
  });
  cipher.setAAD(AAD);

  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(state), "utf8"),
    cipher.final()
  ]);

  return {
    version: ENVELOPE_VERSION,
    algorithm: "aes-256-gcm",
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    updatedAt: new Date().toISOString()
  };
}

export function openTokenState(envelope, secret = getEncryptionSecret()) {
  if (
    envelope?.version !== ENVELOPE_VERSION ||
    envelope?.algorithm !== "aes-256-gcm"
  ) {
    throw new Error("Stored PSN token state has an unsupported format.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveKey(secret),
    Buffer.from(envelope.iv, "base64"),
    { authTagLength: AUTH_TAG_LENGTH }
  );
  decipher.setAAD(AAD);
  decipher.setAuthTag(Buffer.from(envelope.authTag, "base64"));

  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(envelope.ciphertext, "base64")),
    decipher.final()
  ]).toString("utf8");

  return assertTokenState(JSON.parse(plaintext));
}

export function isPersistentTokenStoreConfigured() {
  return Boolean(process.env.PSN_TOKEN_FILE && getEncryptionSecret());
}

export async function loadTokenState() {
  if (!isPersistentTokenStoreConfigured()) return null;
  if (process.env.PSN_TOKEN_FILE) {
    try {
      const raw = await readFile(process.env.PSN_TOKEN_FILE, "utf8");
      return { state: openTokenState(JSON.parse(raw)), etag: createHash("sha256").update(raw).digest("hex") };
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }

}

export async function saveTokenState(state, expectedEtag) {
  if (!isPersistentTokenStoreConfigured()) return null;
  if (process.env.PSN_TOKEN_FILE) {
    // One supervised Node process owns this file; authInFlight serializes refreshes.
    const path = process.env.PSN_TOKEN_FILE;
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    const raw = JSON.stringify(sealTokenState(state));
    const temporary = `${path}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
    await writeFile(temporary, raw, { mode: 0o600, flag: "wx" });
    await rename(temporary, path);
    await chmod(path, 0o600);
    return { etag: createHash("sha256").update(raw).digest("hex") };
  }

}
