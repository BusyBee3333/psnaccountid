# PSN account ID converter

Convert a decimal PSN account ID into the eight-byte little-endian Base64 value used by Chiaki-compatible Remote Play clients. Runs entirely offline on Node.js 22+. No dependencies, network requests, authentication or telemetry. This does not look up usernames or generate pairing codes.

## Install from this checkout

The npm registry release is pending; the commands below work without a registry release:

```sh
npm pack ./packages/converter
npm install ./psnaccountid-converter-0.1.0.tgz
npx --no-install psnaccountid-convert 1
```

`1` is a synthetic example, not an account for pairing. Output:

```json
{
  "accountId": "1",
  "base64AccountId": "AQAAAAAAAAA=",
  "hexAccountId": "0100000000000000"
}
```

## Import

```js
import { formatAccountId } from "psnaccountid-converter";
const { base64AccountId } = formatAccountId("18446744073709551615");
// "//////////8="
```

Keep decimal IDs as strings. JavaScript numbers can lose precision above 2^53 - 1. The accepted range is 0 through 18446744073709551615 inclusive; invalid types/formats throw TypeError, and overflow throws RangeError. Leading zeros are accepted. Hex output is the byte sequence in little-endian order, not conventional numeric hex. Retain Base64 padding. ESM imports are supported; a CommonJS export is not provided.

For a public-username lookup, use [PSNAccountID.com](https://psnaccountid.com/) or the [self-hosted lookup](https://github.com/BusyBee3333/psnaccountid). Independent of Sony and Remote Play client projects.
