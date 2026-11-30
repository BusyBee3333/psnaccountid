/** Input must be a decimal string. Numbers, negative values and overflow are rejected. */
export declare function formatAccountId(accountId: string): {
  /** Eight little-endian bytes encoded as Base64, including padding. */
  base64AccountId: string;
  /** The same little-endian bytes as hex, not big-endian numeric hex. */
  hexAccountId: string;
};
