import assert from "node:assert/strict";
import test from "node:test";

import { validateOnlineId } from "../lib/validation.js";

test("accepts a valid PSN Online ID", () => {
  assert.deepEqual(validateOnlineId("  Example_User-1  "), {
    ok: true,
    onlineId: "Example_User-1"
  });
});

test("rejects spaces and invalid lengths", () => {
  assert.equal(validateOnlineId("bad name").ok, false);
  assert.equal(validateOnlineId("ab").ok, false);
  assert.equal(validateOnlineId("a".repeat(17)).ok, false);
});
