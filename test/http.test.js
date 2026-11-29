import assert from "node:assert/strict";
import test from "node:test";

import { applyCors, getClientIp } from "../lib/http.js";

function responseStub() {
  const headers = new Map();
  return {
    headers,
    setHeader(name, value) {
      headers.set(name, value);
    }
  };
}

test("allows the default local website origin", () => {
  const res = responseStub();
  const allowed = applyCors(
    { headers: { origin: "http://127.0.0.1:8795" } },
    res
  );

  assert.equal(allowed, true);
  assert.equal(
    res.headers.get("Access-Control-Allow-Origin"),
    "http://127.0.0.1:8795"
  );
});

test("rejects unknown and missing origins", () => {
  assert.equal(
    applyCors(
      { headers: { origin: "https://example.com" } },
      responseStub()
    ),
    false
  );
  assert.equal(applyCors({ headers: {} }, responseStub()), false);
});

test("ignores spoofed forwarding headers unless proxy trust is explicitly enabled", () => {
  const original = { proxy: process.env.TRUST_PROXY, cloudflare: process.env.TRUST_CLOUDFLARE };
  const req = { headers: { "x-forwarded-for": "203.0.113.1, 127.0.0.1", "cf-connecting-ip": "203.0.113.2" }, socket: { remoteAddress: "127.0.0.1" } };
  try {
    delete process.env.TRUST_PROXY;
    delete process.env.TRUST_CLOUDFLARE;
    assert.equal(getClientIp(req), "127.0.0.1");
    process.env.TRUST_PROXY = "true";
    assert.equal(getClientIp(req), "203.0.113.1");
    process.env.TRUST_CLOUDFLARE = "true";
    assert.equal(getClientIp(req), "203.0.113.2");
  } finally {
    if (original.proxy === undefined) delete process.env.TRUST_PROXY; else process.env.TRUST_PROXY = original.proxy;
    if (original.cloudflare === undefined) delete process.env.TRUST_CLOUDFLARE; else process.env.TRUST_CLOUDFLARE = original.cloudflare;
  }
});
