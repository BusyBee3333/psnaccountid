import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
const temp = mkdtempSync(join(tmpdir(), "psn-package-"));
const npm = (args, cwd = process.cwd()) => execFileSync("npm", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
try {
  const [pack] = JSON.parse(npm(["pack", "./packages/converter", "--pack-destination", temp, "--json", "--ignore-scripts"]));
  assert.deepEqual(pack.files.map(f => f.path).sort(), ["LICENSE", "README.md", "cli.js", "index.d.ts", "index.js", "package.json"]);
  npm(["install", "--ignore-scripts", "--no-audit", "--no-fund", join(temp, pack.filename)], temp);
  const installed = JSON.parse(readFileSync(join(temp, "node_modules/psnaccountid-converter/package.json")));
  assert.equal(installed.dependencies, undefined);
  assert.equal(installed.scripts, undefined);
  const cli = join(temp, "node_modules/.bin/psnaccountid-convert");
  const run = (id) => JSON.parse(execFileSync(cli, [id], { encoding: "utf8" }));
  assert.equal(run("1").base64AccountId, "AQAAAAAAAAA=");
  assert.equal(run("18446744073709551615").base64AccountId, "//////////8=");
  for (const bad of ["18446744073709551616", "1e3", "-1"]) assert.throws(() => execFileSync(cli, [bad], { stdio: "pipe" }));
  execFileSync(process.execPath, ["--input-type=module", "-e", 'import {formatAccountId} from "psnaccountid-converter"; if (formatAccountId("1").base64AccountId !== "AQAAAAAAAAA=") process.exit(1);'], { cwd: temp });
  console.log("Packed artifact: exact six-file allowlist, offline CLI, uint64 bounds and installed ESM import passed.");
} finally { rmSync(temp, { recursive: true, force: true }); }
