import {
  exchangeAccessCodeForAuthTokens,
  exchangeNpssoForAccessCode,
  exchangeRefreshTokenForAuthTokens,
  makeUniversalSearch
} from "psn-api";

import { formatAccountId } from "./account-id.js";
import {
  isPersistentTokenStoreConfigured,
  loadTokenState,
  saveTokenState
} from "./token-store.js";

let tokenState;
let tokenStateEtag;
let authInFlight;
let hydrationInFlight;
let hydrated = false;
let authSource = "none";
let lastPersistenceError = null;
let lastPersistedAt = null;

function asTokenState(tokens, previousState) {
  if (!tokens?.accessToken) {
    throw new Error("Sony authentication did not return an access token.");
  }

  const now = Date.now();
  const refreshToken = tokens.refreshToken || previousState?.refreshToken;
  const refreshTokenExpiresAt = tokens.refreshTokenExpiresIn
    ? now + Number(tokens.refreshTokenExpiresIn) * 1_000
    : previousState?.refreshTokenExpiresAt || now + 5_184_000 * 1_000;

  if (!refreshToken) {
    throw new Error("Sony authentication did not return a refresh token.");
  }

  return {
    accessToken: tokens.accessToken,
    accessTokenExpiresAt: now + Number(tokens.expiresIn || 3_600) * 1_000,
    refreshToken,
    refreshTokenExpiresAt
  };
}

function hasUsableAccessToken(state) {
  return state && Date.now() < state.accessTokenExpiresAt - 60_000;
}

function hasUsableRefreshToken(state) {
  return (
    state?.refreshToken && Date.now() < state.refreshTokenExpiresAt - 60_000
  );
}

async function hydrateTokenState() {
  if (hydrated) return;
  if (!hydrationInFlight) {
    hydrationInFlight = (async () => {
      try {
        const stored = await loadTokenState();
        if (stored) {
          tokenState = stored.state;
          tokenStateEtag = stored.etag;
          authSource = "durable-store";
        }
        lastPersistenceError = null;
      } catch (error) {
        lastPersistenceError = error?.message || "Token-state load failed.";
        console.error("PSN token-state load failed", {
          name: error?.name || "Error",
          message: lastPersistenceError
        });
      } finally {
        hydrated = true;
        hydrationInFlight = undefined;
      }
    })();
  }

  await hydrationInFlight;
}

async function persistTokenState(state) {
  try {
    const saved = await saveTokenState(state, tokenStateEtag);
    if (saved?.etag) tokenStateEtag = saved.etag;
    if (saved) lastPersistedAt = new Date().toISOString();
    lastPersistenceError = null;
    return state;
  } catch (error) {
    if (
      error?.name === "BlobPreconditionFailedError" ||
      error?.message?.includes("ETag mismatch")
    ) {
      try {
        const winner = await loadTokenState();
        if (winner) {
          tokenStateEtag = winner.etag;
          authSource = "durable-store-race";
          lastPersistenceError = null;
          return hasUsableAccessToken(winner.state) ? winner.state : state;
        }
      } catch (loadError) {
        error = loadError;
      }
    }

    lastPersistenceError = error?.message || "Token-state save failed.";
    console.error("PSN token-state save failed", {
      name: error?.name || "Error",
      message: lastPersistenceError
    });
    return state;
  }
}

async function createTokenState() {
  if (hasUsableRefreshToken(tokenState)) {
    try {
      const refreshed = asTokenState(
        await exchangeRefreshTokenForAuthTokens(tokenState.refreshToken),
        tokenState
      );
      authSource = "refresh-token";
      return await persistTokenState(refreshed);
    } catch {
      try {
        const winner = await loadTokenState();
        if (winner && hasUsableAccessToken(winner.state)) {
          tokenStateEtag = winner.etag;
          authSource = "durable-store-race";
          lastPersistenceError = null;
          return winner.state;
        }
      } catch {
        // The NPSSO bootstrap below remains the recovery path.
      }

      tokenState = undefined;
    }
  }

  const npsso = process.env.PSN_NPSSO?.trim();
  if (!npsso) {
    throw new Error("PSN authentication is not configured.");
  }

  const code = await exchangeNpssoForAccessCode(npsso);
  const bootstrapped = asTokenState(await exchangeAccessCodeForAuthTokens(code));
  authSource = "npsso-bootstrap";
  return await persistTokenState(bootstrapped);
}

export async function getAuthorization() {
  await hydrateTokenState();

  if (hasUsableAccessToken(tokenState)) {
    return { accessToken: tokenState.accessToken };
  }

  if (!authInFlight) authInFlight = createTokenState();

  try {
    tokenState = await authInFlight;
    return { accessToken: tokenState.accessToken };
  } finally {
    authInFlight = undefined;
  }
}

export function getAuthDiagnostics() {
  return {
    persistentStoreConfigured: isPersistentTokenStoreConfigured(),
    persistentStateSaved: Boolean(lastPersistedAt || tokenStateEtag),
    authSource,
    lastPersistedAt,
    persistenceHealthy: !lastPersistenceError
  };
}

export function findExactAccount(response, requestedOnlineId) {
  const requested = requestedOnlineId.toLowerCase();

  for (const domain of response?.domainResponses || []) {
    for (const result of domain?.results || []) {
      const onlineId = result?.socialMetadata?.onlineId;
      const accountId = result?.socialMetadata?.accountId;

      if (
        typeof onlineId === "string" &&
        typeof accountId === "string" &&
        onlineId.toLowerCase() === requested
      ) {
        return { onlineId, accountId };
      }
    }
  }

  return null;
}

export async function lookupAccountId(onlineId) {
  const authorization = await getAuthorization();
  const response = await makeUniversalSearch(
    authorization,
    onlineId,
    "SocialAllAccounts"
  );

  if (response?.error) {
    throw new Error("Sony rejected the authenticated lookup request.");
  }

  const account = findExactAccount(response, onlineId);
  if (!account) return null;

  return {
    ...account,
    ...formatAccountId(account.accountId)
  };
}

export function clearAuthForTests() {
  tokenState = undefined;
  tokenStateEtag = undefined;
  authInFlight = undefined;
  hydrationInFlight = undefined;
  hydrated = false;
  authSource = "none";
  lastPersistenceError = null;
  lastPersistedAt = null;
}
