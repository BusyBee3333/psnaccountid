import assert from "node:assert/strict";
import test from "node:test";

import { formatAccountId } from "../lib/account-id.js";

test("formats a numeric PSN account ID for Chiaki", () => {
  assert.deepEqual(formatAccountId("962157895908076652"), {
    base64AccountId: "bCxwM4JFWg0=",
    hexAccountId: "6c2c703382455a0d"
  });
});

test("rejects non-numeric account IDs", () => {
  assert.throws(() => formatAccountId("not-an-id"), TypeError);
});

test("preserves uint64 precision and rejects values that cannot be represented", () => {
  assert.deepEqual(formatAccountId("18446744073709551615"), {
    base64AccountId: "//////////8=",
    hexAccountId: "ffffffffffffffff"
  });
  assert.equal(formatAccountId("0").base64AccountId, "AAAAAAAAAAA=");
  assert.equal(formatAccountId("1").base64AccountId, "AQAAAAAAAAA=");
  assert.throws(() => formatAccountId("18446744073709551616"), RangeError);
  assert.throws(() => formatAccountId(18446744073709551615), TypeError);
  for (const invalid of ["-1", "1.5", "1e3", "", " 1", null]) {
    assert.throws(() => formatAccountId(invalid), TypeError);
  }
});
