import assert from "node:assert/strict";
import test from "node:test";

import { findExactAccount } from "../lib/psn.js";

test("finds an exact case-insensitive account match", () => {
  const response = {
    domainResponses: [
      {
        results: [
          { socialMetadata: { onlineId: "OtherUser", accountId: "1" } },
          { socialMetadata: { onlineId: "Example_User", accountId: "42" } }
        ]
      }
    ]
  };

  assert.deepEqual(findExactAccount(response, "example_user"), {
    onlineId: "Example_User",
    accountId: "42"
  });
});

test("does not return partial username matches", () => {
  const response = {
    domainResponses: [
      {
        results: [
          { socialMetadata: { onlineId: "Example_User_2", accountId: "42" } }
        ]
      }
    ]
  };

  assert.equal(findExactAccount(response, "Example_User"), null);
});
