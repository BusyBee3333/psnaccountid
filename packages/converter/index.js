export function formatAccountId(accountId) {
  if (typeof accountId !== "string" || !/^\d+$/.test(accountId)) {
    throw new TypeError("PSN account ID must contain digits only.");
  }

  const numeric = BigInt(accountId);
  if (numeric < 0n || numeric > 0xffffffffffffffffn) {
    throw new RangeError("PSN account ID must fit in an unsigned 64-bit value.");
  }

  const bigEndianHex = numeric.toString(16).padStart(16, "0");
  const littleEndian = Buffer.from(bigEndianHex, "hex").reverse();

  return {
    base64AccountId: littleEndian.toString("base64"),
    hexAccountId: littleEndian.toString("hex")
  };
}
