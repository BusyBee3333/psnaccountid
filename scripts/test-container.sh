#!/usr/bin/env bash
set -euo pipefail
image=psnaccountid-smoke
container=psnaccountid-smoke-$$
volume=psnaccountid-smoke-$$
cleanup() { docker rm -f "$container" >/dev/null 2>&1 || true; docker volume rm "$volume" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker build -t "$image" .
docker volume create "$volume" >/dev/null
docker run -d --name "$container" --read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /tmp --mount "type=volume,src=$volume,dst=/data" -p 127.0.0.1:8796:8795 "$image" >/dev/null
for attempt in {1..30}; do
  if curl -fsS http://127.0.0.1:8796/ > /tmp/psn-container-home.html; then break; fi
  sleep 1
done
curl -fsS http://127.0.0.1:8796/ | grep -q 'PSN Account ID'
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8796/api/health)" = 503
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8796/private/tokens.json)" = 404
test "$(docker exec "$container" id -u)" = 1000
docker exec "$container" node --input-type=module -e '
import { writeFileSync, readFileSync, statSync, existsSync } from "node:fs";
import { saveTokenState, loadTokenState } from "./lib/token-store.js";
process.env.PSN_TOKEN_ENCRYPTION_KEY = "container-test-only";
const state = { accessToken:"synthetic-access", refreshToken:"synthetic-refresh", accessTokenExpiresAt:1, refreshTokenExpiresAt:2 };
await saveTokenState(state);
if ((await loadTokenState()).state.accessToken !== state.accessToken) throw Error("read failed");
if (readFileSync("/data/tokens.json", "utf8").includes("synthetic-access")) throw Error("unencrypted");
if ((statSync("/data/tokens.json").mode & 0o777) !== 0o600) throw Error("permissions");
for (const path of ["/app/.env", "/app/.git", "/app/private"]) if (existsSync(path)) throw Error("private path in image");
try { writeFileSync("/app/should-fail", "x"); throw Error("writable root"); } catch(e) { if (!["EROFS", "EACCES"].includes(e.code)) throw e; }
'
docker rm -f "$container" >/dev/null
docker run --rm --read-only --mount "type=volume,src=$volume,dst=/data" "$image" node --input-type=module -e '
import { loadTokenState } from "./lib/token-store.js";
process.env.PSN_TOKEN_ENCRYPTION_KEY = "container-test-only";
if ((await loadTokenState()).state.accessToken !== "synthetic-access") throw Error("persistence failed");
'
echo "Container smoke passed: UI, degraded health, non-root, private file boundary, encrypted persistence across replacement."
