#!/usr/bin/env node
import { formatAccountId } from "./index.js";
try {
  if (process.argv.length !== 3) throw new Error("Usage: psnaccountid-convert <decimal-account-id>");
  const accountId = process.argv[2];
  console.log(JSON.stringify({ accountId, ...formatAccountId(accountId) }, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
