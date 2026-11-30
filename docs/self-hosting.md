# Self-host the lookup

Use Node.js 22 or newer and one supervised Node process. No paid Vercel plan is required. The default storage is an encrypted local file.

## Configure

1. Run `npm ci`, then copy `.env.example` to `.env` and restrict access to that file (`chmod 600 .env` on macOS/Linux).
2. Obtain an NPSSO for an account you operate using the [psn-api authentication documentation](https://psn-api.achievements.app/authentication/authenticating-manually). Put it in `PSN_NPSSO`. Never collect visitors' Sony passwords or session cookies.
3. Generate separate random values for `PSN_TOKEN_ENCRYPTION_KEY` and `CRON_SECRET`. For example, run `openssl rand -hex 32` twice locally and place each output directly into the private environment file. Do not commit or paste them into an issue.
4. Set `PSN_TOKEN_FILE` to a private writable path outside anything served publicly. The example uses `./private/tokens.json`, ignored by Git.
5. Set `PSN_CANARY_USERNAME` to a public Online ID you control. The server checks it at startup and every six hours, without using the response cache.
6. Run `npm start` from this project directory, then visit `http://127.0.0.1:8795`.

On first lookup the server uses NPSSO to bootstrap access and refresh tokens. Later requests reuse or refresh them. The token file uses AES-256-GCM encryption and owner-only permissions. Keep the encryption key stable across restarts. Tokens can expire or be revoked; automatic refresh is not a permanent authentication guarantee. A failed canary or a 502 may require renewed operator authentication.

The file adapter is for one process only, not a shared multi-replica deployment. This export intentionally uses only the local file adapter.

## Public deployment

Use a supervised process plus a trusted HTTPS reverse proxy or tunnel to loopback. Set `ALLOWED_ORIGINS` to your actual frontend origins, comma separated, without paths or trailing slashes. The API requires an allowed Origin even for command-line requests. This is browser policy, **not authentication**: an arbitrary HTTP client can send an Origin header.

Leave `TRUST_PROXY` and `TRUST_CLOUDFLARE` false unless the server can only be reached through a trusted proxy that overwrites the respective IP header. Trusting arbitrary client headers defeats per-IP limits. A public service also needs edge abuse controls, monitoring, and an operator privacy notice. The in-memory rate limit is not a distributed abuse-prevention system.

Keep `.env`, encryption keys and token files private. Do not serve the project directory with a generic static server. Back up encrypted tokens and their encryption key separately, with appropriate access controls. Cache and rate limits reset when the process restarts.

## Verify

`GET /api/health` returns 200 only when persistence is configured and a recent in-process canary passed; 503 means degraded or not yet initialized. It does not expose tokens. A successful ordinary lookup may still be cached, so it does not on its own prove fresh Sony authentication.

Try your own Online ID in the browser, check the displayed numeric and encoded IDs, and check the health response after startup. Use the [API reference](api.md) for status codes. Monitor from outside your host as well as locally.

## Docker Compose

Requires Docker Engine/Desktop and the Compose plugin. From this checkout:

```sh
cp .env.example .env
chmod 600 .env
# Edit .env locally with your own operator credentials and random secrets.
docker compose up --build -d
docker compose ps
```

Open http://127.0.0.1:8796. Compose binds the host port only to loopback; it does not expose a public service. Port 8796 avoids the usual native port 8795. Stop any development preview already using 8796 first.

The container listens on 0.0.0.0 internally so Docker can forward requests. Native `node server.js` retains its loopback default; `HOST` is an explicit override. Compose fixes the internal port, token path and allowed origins rather than inheriting production paths. For a remote HTTPS deployment, deliberately configure the actual allowed origin and trusted proxy boundary; do not expose the host port to the internet as a shortcut.

The image runs as uid 1000 with a read-only root filesystem, dropped Linux capabilities and a writable named volume at `/data`. Fresh volumes get an owner-only directory. A nonempty existing volume must already be writable by uid 1000. Never bake `.env` or tokens into the image; the build context uses an explicit file allowlist.

`restart: unless-stopped` restarts an exited process when Docker is running. An unhealthy health check alone does **not** restart it. `/api/health` remains 503 until credentials, encrypted storage and a successful canary are configured; serving the form does not prove Sony authentication works. Docker Desktop must itself start after login for a Mac-hosted container to return after reboot.

```sh
docker compose logs --tail=30 lookup
docker compose down
```

`down` keeps token state. Do not use `down -v` unless intentionally deleting the volume. Keep the encryption key stable and back up the volume and key separately. Do not run multiple replicas against the same token file. This example has no deployment connection to PSNAccountID.com.

CI builds the image and checks non-root execution, loopback host access, unconfigured health, private-file denial, encryption and persistence across container replacement using synthetic tokens. It does not test real Sony credentials or console pairing.
