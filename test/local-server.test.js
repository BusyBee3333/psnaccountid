import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, stat, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadTokenState, saveTokenState } from "../lib/token-store.js";
import { createApp } from "../server.js";

test("local credentials survive reload, stay encrypted, and are owner-only", async () => {
  const dir = await mkdtemp(join(tmpdir(), "psn-test-"));
  process.env.PSN_TOKEN_FILE = join(dir, "tokens.json");
  process.env.PSN_TOKEN_ENCRYPTION_KEY = "test-only-key";
  try {
    assert.equal(await loadTokenState(), null);
    const state = {accessToken:"test-access",refreshToken:"test-refresh",accessTokenExpiresAt:1,refreshTokenExpiresAt:2};
    await saveTokenState(state);
    assert.deepEqual((await loadTokenState()).state, state);
    assert.equal((await readFile(process.env.PSN_TOKEN_FILE,"utf8")).includes("test-access"),false);
    assert.equal((await stat(process.env.PSN_TOKEN_FILE)).mode & 0o777,0o600);
    process.env.PSN_TOKEN_ENCRYPTION_KEY = "wrong-key";
    await assert.rejects(loadTokenState());
  } finally {
    delete process.env.PSN_TOKEN_FILE; delete process.env.PSN_TOKEN_ENCRYPTION_KEY;
    await rm(dir,{recursive:true,force:true});
  }
});

test("HTTP boundary rejects untrusted origins, oversized payloads and private files", async () => {
  const app = createApp();
  await new Promise(r=>app.listen(0,"127.0.0.1",r));
  const base=`http://127.0.0.1:${app.address().port}`;
  try {
    assert.equal((await fetch(base+'/api/lookup',{method:'POST',headers:{'content-type':'application/json',origin:'https://evil.example'},body:'{}'})).status,403);
    assert.equal((await fetch(base+'/api/lookup',{method:'POST',headers:{'content-type':'application/json',origin:'http://127.0.0.1:8795'},body:JSON.stringify({username:'x'.repeat(3000)})})).status,413);
    assert.equal((await fetch(base+'/api/lookup',{method:'POST',headers:{'content-type':'application/json',origin:'http://127.0.0.1:8795'},body:'{"username":"!"}'})).status,400);
    assert.equal((await fetch(base+'/api/health')).status,503);
    assert.equal((await fetch(base+'/api/cron-health')).status,401);
    assert.equal((await fetch(base+'/private/runtime.env')).status,404);
  } finally { await new Promise(r=>app.close(r)); }
});
