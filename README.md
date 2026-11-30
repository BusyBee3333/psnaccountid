# PSN Account ID

A self-hosted PSN username lookup and a dependency-free account-ID converter for Remote Play setup. Maintained by [PSNAccountID.com](https://psnaccountid.com/).

The lookup returns the exact matching Online ID, decimal account ID, and the eight-byte little-endian Base64 value used by Chiaki-compatible clients. It includes a browser form, Node HTTP server, rate limits, result caching, encrypted token persistence, and a health check.

**For players:** use the [hosted lookup](https://psnaccountid.com/) or follow the [Remote Play setup guide](docs/remote-play-setup.md).

**For developers:** use the converter without an account, or run the full lookup with your own operator-owned Sony authentication. No service credentials are included. This is an unofficial project, not affiliated with Sony, Chiaki, PXPlay, or Veyra.

## See the lookup

![Synthetic demonstration showing a username, numeric account ID and Base64 result](docs/images/lookup-demo.jpg)

The screenshot uses `ExamplePlayer` and account ID `1` as synthetic examples. No Sony connection or real account is involved. Reproduce it locally with `node scripts/demo.mjs`, open http://127.0.0.1:8801, and enter `ExamplePlayer`. This demo is separate from the real lookup server and is excluded from the Docker image and converter package.

## Easier installation

- **Offline CLI/library:** [pack and install the standalone converter](packages/converter/README.md). No dependencies or Sony sign-in. The npm registry release is pending.
- **Self-hosted lookup:** [Docker Compose setup](docs/self-hosting.md#docker-compose) includes encrypted persistent storage and process restart configuration.

## Convert an existing numeric ID

Requires Node.js 22 or later. No installation, network connection, or Sony sign-in is needed for this command:

```sh
node bin/convert.js 1
```

```json
{
  "accountId": "1",
  "base64AccountId": "AQAAAAAAAAA=",
  "hexAccountId": "0100000000000000"
}
```

`1` is a synthetic format example, not an account to use for pairing. `hexAccountId` is the **little-endian byte sequence**, not conventional big-endian numeric hex. Keep real decimal IDs as strings to avoid rounding above JavaScript's safe-integer limit. Encoding the decimal digits as text is incorrect.

```js
import { formatAccountId } from "./lib/account-id.js";
const encoded = formatAccountId("1");
```

## Run the lookup locally

```sh
npm ci
cp .env.example .env
# Fill in your own configuration as described below.
npm start
```

Open `http://127.0.0.1:8795`. The browser talks to your own server; it does not send requests to the hosted PSNAccountID service. Before lookup will work, configure the Sony bootstrap, encryption key, token file, health-check username and cron secret in [self-hosting](docs/self-hosting.md). Blank credentials intentionally do not work.

The server listens on loopback. The local frontend has `noindex` so a self-hosted instance is not accidentally presented as a public content site.

## Documentation

- [Complete Remote Play setup: username, account ID and pairing PIN](docs/remote-play-setup.md)
- [Self-hosting, authentication and operational limits](docs/self-hosting.md)
- [HTTP API and error responses](docs/api.md)
- [Security and privacy](SECURITY.md)
- [Contributing](CONTRIBUTING.md)

## Check the code

```sh
npm ci
npm run check
npm test
```

Tests use synthetic credentials and local HTTP requests. They do not prove live Sony availability or pairing on physical hardware. The upstream `psn-api` dependency is unofficial and Sony behavior may change.

## License and credits

Original project code is MIT licensed. Dependencies retain their own licenses; see [third-party notices](THIRD_PARTY_NOTICES.md). Remote Play client names are used for identification, not endorsement.
