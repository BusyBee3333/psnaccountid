# Security and privacy

The browser submits only a public Online ID to the instance operator's server. The server uses the operator's Sony authentication to search accounts. It caches successful results and missing-result responses in memory. Hosting providers may separately log request metadata; operators must describe their own practices.

NPSSO, access tokens, refresh tokens, encryption keys and cron secrets are credentials. Never include them in issues, pull requests, screenshots or client-side code. This repository contains no production environment or token store. `.gitignore` is a convenience, not a secret scanner.

For a suspected vulnerability, use GitHub's private vulnerability reporting if enabled. Otherwise open a minimal issue asking for a private contact, without exploit details or credentials. Do not publish secrets to demonstrate a bug.

The project is unofficial, with no uptime or hardware-compatibility guarantee. Origin checking is not authentication. For internet exposure use HTTPS, a trusted proxy and independent abuse controls. Account IDs are identifiers, not pairing authorization; connecting still requires the correct console/account setup and temporary pairing code.
