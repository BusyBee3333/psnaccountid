# PSN account ID and Remote Play setup

This guide covers the account-ID step within a full local pairing workflow. Use a PlayStation and account you are authorized to access. It does not replace your client's current instructions or test compatibility with every device.

## 1. Prepare the console and client

Enable Remote Play on the console. For PS5 this is under Settings → System → Remote Play. For PS4 use Settings → Remote Play Connection Settings. Sony also documents the primary-PS4 requirement and rest-mode network settings in its [official Remote Play guide](https://www.playstation.com/en-us/support/games/playstation-remote-play-on-pc-and-mac/).

Install your client from its official project or vendor. Put the console and client on the same trusted network for initial pairing. Try local streaming before troubleshooting an internet connection.

Current chiaki-ng supports PSN sign-in, automatic registration where available, and a built-in Public Lookup option for manual registration. Start with its [official configuration instructions](https://chiaki-ng.github.io/chiaki-ng/setup/configuration/). Sony's official Remote Play application handles sign-in itself; it does not require this external account-ID lookup.

## 2. Identify the field your guide asks for

| Field | Value |
| --- | --- |
| PSN Online ID | Your public username, not your sign-in email |
| Numeric account ID | A full decimal integer, preserved as text |
| Base64 account ID | The same integer as eight little-endian bytes encoded in Base64 |
| Remote Play pairing PIN | A temporary eight-digit code displayed on your console |
| Console login PIN | A separate console login passcode, if configured |
| Console address | The PlayStation's local network address, not the client device's address |

If your client requires an account ID and its normal lookup is unavailable, [PSNAccountID.com](https://psnaccountid.com/) can look up your public username without asking for your PlayStation password. Copy the numeric or encoded result according to the field label. A self-hosted instance of this repository offers the same form using its operator's own authentication.

Already have the decimal number? Run `node bin/convert.js YOUR_DECIMAL_ID` from this repository. This conversion is offline. Do not pass the number through a spreadsheet's numeric formatting or a JavaScript `Number` first: large IDs can be rounded. A Base64 ID is 12 characters including the final `=` and decodes to eight bytes. Generic text-to-Base64 encoding of the decimal digits produces a different value.

## 3. Pair the account with the console

On PS5 open Settings → System → Remote Play → Pair Device (some interfaces use Link Device). On PS4 open Settings → Remote Play Connection Settings → Add Device. Use the displayed temporary code in your client's Remote Play PIN field. Preserve leading zeroes and obtain a fresh code if it expires.

Use the account ID belonging to the intended console user. Save/register the console, then start a local stream. An account ID alone does not grant access to a console.

For [3DSRP](https://github.com/aurorastudios84/3dsrp), the New 3DS direct client asks for the console address, Base64 account ID and pairing code. The original 3DS relay workflow pairs in the Android or Windows companion; the handheld connects to that companion. These are different addresses and setup paths.

## 4. Resolve the right problem

- **Account ID rejected:** check the requested format, complete value and intended username. Do not replace a pairing PIN with an account ID.
- **Pairing code rejected:** generate a fresh code, preserve leading zeroes, and check the console address and account.
- **Console not discovered:** follow the client's manual local-IP registration instructions. A different account-ID tool cannot repair discovery or routing.
- **Local streaming works but internet streaming fails:** follow your client's remote connection instructions. Account lookup and network traversal are separate steps.
- **Lookup unavailable:** check the instance health endpoint; a self-hosted operator may need to renew Sony authentication. A cached result is not evidence of a fresh authenticated lookup.

## GTA and Veyra tutorials

If a GTA tutorial uses Veyra's PS5 Remote Play input, its account-ID step belongs to console pairing. It is not a special GTA account ID, a Rockstar/Social Club identifier, a game entitlement, or a way to run a PlayStation game natively on Windows. Veyra's capture-card/video inputs have a different workflow; do not assume every Veyra input needs a PSN ID.

Follow the [official Veyra account-ID instructions](https://github.com/Likely7/Veyra-NRVideo/blob/main/docs/PSN_ACCOUNT_ID.md) for the current accepted format. Our [GTA/Veyra walkthrough](https://psnaccountid.com/guides/gta-6-veyra-psn-account-id) explains this pairing distinction. An ID lookup does not change frame rate, graphics quality, game availability or hardware compatibility.

Documentation reviewed against project and Sony instructions on 2026-11-29. Physical-console pairing was not tested as part of this repository export.
