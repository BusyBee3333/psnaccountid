import assert from "node:assert/strict";
import test from "node:test";

import { openTokenState, sealTokenState } from "../lib/token-store.js";

const tokenState = {
  accessToken: "access-secret",
  accessTokenExpiresAt: 1_800_000_000_000,
  refreshToken: "refresh-secret",
  refreshTokenExpiresAt: 1_900_000_000_000
};

test("encrypts and decrypts durable token state", () => {
  const envelope = sealTokenState(tokenState, "test-encryption-secret");

  assert.equal(JSON.stringify(envelope).includes("access-secret"), false);
  assert.equal(JSON.stringify(envelope).includes("refresh-secret"), false);
  assert.deepEqual(
    openTokenState(envelope, "test-encryption-secret"),
    tokenState
  );
});

test("rejects durable token state encrypted with another key", () => {
  const envelope = sealTokenState(tokenState, "correct-secret");

  assert.throws(
    () => openTokenState(envelope, "wrong-secret"),
    /authenticate data|Unsupported state/
  );
});

test("rejects malformed token state before encryption", () => {
  assert.throws(
    () => sealTokenState({ accessToken: "missing-refresh" }, "test-secret"),
    /invalid/
  );
});
