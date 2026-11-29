# HTTP API

## POST /api/lookup

Send `Content-Type: application/json` and an allowed `Origin`. Body:

```json
{"username":"your-online-id"}
```

The username accepts 3–16 letters, numbers, underscores or hyphens. Matching is exact and case-insensitive; a partial search result is never substituted.

Success returns `onlineId`, `accountId` (decimal **string**), `base64AccountId`, `hexAccountId` (little-endian byte hex), and `cached` (boolean). Positive results are cached for 24 hours by default; missing results for five minutes. HTTP responses use `Cache-Control: no-store`; the result cache is server memory.

| Status | Meaning |
| --- | --- |
| 200 | Exact account match, possibly cached |
| 400 | Missing or invalid username/JSON |
| 403 | Missing or unapproved Origin |
| 404 | No exact match returned by Sony's search; not proof an account never existed |
| 405 | Wrong method |
| 413 | Body exceeds 2,048 bytes |
| 415 | Content type is not JSON |
| 429 | Local rate limit; respect `Retry-After` |
| 502 | Authentication or upstream lookup unavailable |

`OPTIONS /api/lookup` supports preflight from configured origins. Rate-limit headers report remaining requests and reset time. Do not bulk-enumerate accounts.

## GET /api/health

Returns 200 or 503 with readiness, persistence configuration and the last successful canary timestamp. Startup initializes the scheduled canary; importing `createApp()` alone does not start it.

## GET /api/cron-health

Requires `Authorization: Bearer <CRON_SECRET>`. Performs an uncached lookup of the operator's configured canary username. A manual call returns its own result; the server's scheduled runner records the readiness state used by `/api/health`.

Never put the cron secret in a URL or client-side JavaScript.
