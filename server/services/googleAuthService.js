const crypto = require('crypto');
const ApiError = require('./ApiError');

const GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ALLOWED_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);
const CLOCK_SKEW_MS = 30 * 1000;
const MIN_CACHE_TTL_MS = 60 * 1000;
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;

let jwksCache = {
  keys: [],
  expiresAt: 0,
};
let inFlightJwks = null;

/** Returns all configured Google OAuth Client IDs (supports comma-separated values). */
const getAllowedGoogleClientIds = () =>
  (process.env.GOOGLE_CLIENT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

/** Returns the primary Google OAuth Client ID, or empty string if unconfigured. */
const getPrimaryGoogleClientId = () => getAllowedGoogleClientIds()[0] || '';

const isGoogleAuthConfigured = () => getAllowedGoogleClientIds().length > 0;

const parseCacheMaxAgeMs = (cacheControlHeader) => {
  if (!cacheControlHeader) return DEFAULT_CACHE_TTL_MS;
  const match = String(cacheControlHeader).match(/max-age=(\d+)/i);
  if (!match) return DEFAULT_CACHE_TTL_MS;
  const seconds = Number.parseInt(match[1], 10);
  if (!Number.isFinite(seconds) || seconds <= 0) return DEFAULT_CACHE_TTL_MS;
  return Math.max(MIN_CACHE_TTL_MS, seconds * 1000);
};

const decodeBase64UrlJson = (segment, label) => {
  try {
    const json = Buffer.from(segment, 'base64url').toString('utf8');
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Not a JSON object');
    }
    return parsed;
  } catch {
    throw new ApiError(401, `Invalid Google token ${label}`);
  }
};

/**
 * Fetches Google's public JWKS keys. Kept as a property on exports so tests
 * can inject a local RSA JWK set without making outbound HTTP calls.
 */
const fetchGoogleJwks = async () => {
  const response = await fetch(GOOGLE_CERTS_URL, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new ApiError(503, 'Unable to fetch Google verification keys');
  }
  const body = await response.json();
  if (!body || !Array.isArray(body.keys)) {
    throw new ApiError(503, 'Invalid Google verification keys response');
  }
  return {
    keys: body.keys,
    ttlMs: parseCacheMaxAgeMs(response.headers.get('cache-control')),
  };
};

const loadJwks = async (forceRefresh = false) => {
  if (!forceRefresh && jwksCache.keys.length > 0 && Date.now() < jwksCache.expiresAt) {
    return jwksCache.keys;
  }

  if (!inFlightJwks) {
    inFlightJwks = (async () => {
      const result = await exports.fetchGoogleJwks();
      const keys = Array.isArray(result) ? result : result?.keys || [];
      const ttlMs =
        result && typeof result.ttlMs === 'number' ? result.ttlMs : DEFAULT_CACHE_TTL_MS;
      jwksCache = {
        keys,
        expiresAt: Date.now() + ttlMs,
      };
      return keys;
    })().finally(() => {
      inFlightJwks = null;
    });
  }

  return inFlightJwks;
};

const findSigningKey = async (kid) => {
  let keys = await loadJwks(false);
  let jwk = keys.find((k) => k && k.kid === kid && k.kty === 'RSA');
  if (!jwk) {
    // Key rotation: refresh once when an unseen kid arrives.
    keys = await loadJwks(true);
    jwk = keys.find((k) => k && k.kid === kid && k.kty === 'RSA');
  }
  return jwk || null;
};

const clearJwksCache = () => {
  jwksCache = { keys: [], expiresAt: 0 };
  inFlightJwks = null;
};

/**
 * Verifies a Google Identity Services ID token (JWT) against Google's RS256 JWKS
 * and validates issuer, audience, expiry, subject, and verified email claims.
 */
const verifyGoogleIdToken = async (idToken) => {
  const allowedClientIds = getAllowedGoogleClientIds();
  if (allowedClientIds.length === 0) {
    throw new ApiError(503, 'Google Sign-In is not configured on the server');
  }

  if (typeof idToken !== 'string' || !idToken.trim()) {
    throw new ApiError(400, 'Google credential token is required');
  }

  const parts = idToken.trim().split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new ApiError(401, 'Invalid Google credential format');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson(headerB64, 'header');
  const payload = decodeBase64UrlJson(payloadB64, 'payload');

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new ApiError(401, 'Unsupported Google token signature algorithm');
  }

  const jwk = await findSigningKey(header.kid);
  if (!jwk) {
    throw new ApiError(401, 'Google signing key not found');
  }

  let publicKey;
  try {
    publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  } catch {
    throw new ApiError(401, 'Invalid Google signing key');
  }

  const signature = Buffer.from(signatureB64, 'base64url');
  const signedContent = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
  const signatureValid = crypto.verify('RSA-SHA256', signedContent, publicKey, signature);

  if (!signatureValid) {
    throw new ApiError(401, 'Invalid Google token signature');
  }

  if (!ALLOWED_ISSUERS.has(payload.iss)) {
    throw new ApiError(401, 'Invalid Google token issuer');
  }

  if (typeof payload.aud !== 'string' || !allowedClientIds.includes(payload.aud)) {
    throw new ApiError(401, 'Google token audience mismatch');
  }

  const nowMs = Date.now();
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= nowMs - CLOCK_SKEW_MS) {
    throw new ApiError(401, 'Google token has expired');
  }

  if (typeof payload.nbf === 'number' && payload.nbf * 1000 > nowMs + CLOCK_SKEW_MS) {
    throw new ApiError(401, 'Google token is not valid yet');
  }

  if (typeof payload.sub !== 'string' || !payload.sub.trim()) {
    throw new ApiError(401, 'Google account identifier missing');
  }

  if (typeof payload.email !== 'string' || !payload.email.trim()) {
    throw new ApiError(401, 'Google account email missing');
  }

  if (payload.email_verified !== true) {
    throw new ApiError(401, 'Google email address must be verified');
  }

  return {
    googleId: payload.sub.trim(),
    email: payload.email.trim().toLowerCase(),
    name: typeof payload.name === 'string' ? payload.name.trim() : '',
    picture: typeof payload.picture === 'string' ? payload.picture.trim() : '',
  };
};

exports.getAllowedGoogleClientIds = getAllowedGoogleClientIds;
exports.getPrimaryGoogleClientId = getPrimaryGoogleClientId;
exports.isGoogleAuthConfigured = isGoogleAuthConfigured;
exports.fetchGoogleJwks = fetchGoogleJwks;
exports.clearJwksCache = clearJwksCache;
exports.verifyGoogleIdToken = verifyGoogleIdToken;
