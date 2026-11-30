# Release the converter

The standalone package is `packages/converter`; the root lookup application remains private to npm (`private: true`). Never publish the root or include operator credentials.

1. Run `npm ci --ignore-scripts`, `npm run check`, `npm test`, and `npm run test:package` from the root. Check the PR's Linux container job too.
2. Run `npm pack ./packages/converter --pack-destination /tmp`. Inspect the exact six-file artifact: `package.json`, `index.js`, `index.d.ts`, `cli.js`, `README.md`, `LICENSE`. The package test installs this tarball in a clean directory and checks its CLI and import.
3. With the intended npm maintainer signed in, verify `npm whoami`. The proposed name `psnaccountid-converter` was unregistered when checked on 2026-11-30 UTC; availability is not a reservation. Verify ownership/name availability again before publication.
4. From `packages/converter`, run `npm publish --dry-run`, then publish the reviewed version with `npm publish --access public`. Follow npm's authentication/2FA prompt in the user's session; never put tokens in source or chat.
5. Verify registry metadata and install the exact version into a clean directory. Only then update the README to advertise registry `npm install psnaccountid-converter` / `npx --package psnaccountid-converter psnaccountid-convert` commands.

Current state: locally packed and tested, not published. Buba has no authenticated npm session. No automatic publishing workflow or npm secret is configured.
