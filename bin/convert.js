import { formatAccountId } from "../lib/account-id.js";

try {
  const accountId = process.argv[2];
  if (process.argv.length !== 3) throw new Error("Usage: node bin/convert.js <decimal-account-id>");
  console.log(JSON.stringify({ accountId, ...formatAccountId(accountId) }, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
