const cloudinary = require('cloudinary').v2;
const ApiError = require('../services/ApiError');

const getCloudinaryCredentials = () => ({
  cloud_name: String(process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  api_key: String(process.env.CLOUDINARY_API_KEY || '').trim(),
  api_secret: String(process.env.CLOUDINARY_API_SECRET || '').trim(),
});

const getUploadPreset = () => String(process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();

const getMissingCloudinaryVars = () => {
  const { cloud_name, api_key, api_secret } = getCloudinaryCredentials();
  const missing = [];
  if (!cloud_name) missing.push('CLOUDINARY_CLOUD_NAME');
  if (!api_key) missing.push('CLOUDINARY_API_KEY');
  if (!api_secret) missing.push('CLOUDINARY_API_SECRET');
  return missing;
};

const isCloudinaryConfigured = () => getMissingCloudinaryVars().length === 0;

/**
 * Serializes a Cloudinary/network error for logs without leaking credentials
 * (Cloudinary's `request_options.auth` can hold `api_key:api_secret`).
 */
const serializeCloudinaryError = (err) => {
  if (!err || typeof err !== 'object') {
    return JSON.stringify({ error: String(err) }, null, 2);
  }
  const sanitize = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    const out = Array.isArray(obj) ? [] : {};
    for (const key of Object.keys(obj)) {
      if (/^(auth|authorization|api_secret|api_key)$/i.test(key)) {
        out[key] = '[redacted]';
      } else if (key === 'request_options' && obj[key] && typeof obj[key] === 'object') {
        out[key] = sanitize(obj[key]);
      } else if (key === 'headers' && obj[key] && typeof obj[key] === 'object') {
        out[key] = sanitize(obj[key]);
      } else {
        out[key] = obj[key];
      }
    }
    return out;
  };
  try {
    const plain = sanitize({
      name: err.name,
      message: err.message,
      http_code: err.http_code,
      statusCode: err.statusCode,
      code: err.code,
      error: err.error ? sanitize(err.error) : undefined,
      ...sanitize(err),
    });
    return JSON.stringify(plain, null, 2);
  } catch {
    return JSON.stringify({ message: err.message || String(err) }, null, 2);
  }
};

const validateCloudinaryCredentials = async () => {
  if (!isCloudinaryConfigured()) {
    return { configured: false, valid: false, missing: getMissingCloudinaryVars() };
  }
  try {
    await cloudinary.api.ping();
    console.log(
      `[cloudinary] credential check succeeded (cloud=${getCloudinaryCredentials().cloud_name})`
    );
    return { configured: true, valid: true };
  } catch (err) {
    const httpCode = Number(err?.http_code || err?.error?.http_code || err?.statusCode || 0);
    console.error(
      `[cloudinary] credential check failed (http=${httpCode || 'n/a'}):\n${serializeCloudinaryError(err)}`
    );
    return { configured: true, valid: false, httpCode };
  }
};

const configureCloudinary = () => {
  const missing = getMissingCloudinaryVars();
  if (missing.length === 0) {
    const creds = getCloudinaryCredentials();
    cloudinary.config(creds);
    console.log(
      `Cloudinary configured (cloud=${creds.cloud_name}${
        getUploadPreset() ? ', upload_preset=set' : ''
      })`
    );
    if (process.env.NODE_ENV !== 'test') {
      validateCloudinaryCredentials();
    }
    return true;
  }
  console.warn(
    `[cloudinary] not configured - missing ${missing.join(', ')}. Image file uploads will be rejected with 503.`
  );
  return false;
};

/**
 * Streams an in-memory buffer to Cloudinary.
 *
 * Sets `disable_promises: true` because cloudinary@1.41.3's `upload_stream`
 * otherwise creates an internal `Q.defer()` promise that it never returns,
 * causing an `unhandledRejection: [object Object]` on 403/network errors.
 */
const uploadBufferToCloudinary = async (buffer, options = {}) => {
  const missing = getMissingCloudinaryVars();
  if (missing.length > 0) {
    throw new ApiError(
      503,
      `Cloudinary is not configured on the server. Missing: ${missing.join(', ')}.`
    );
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ApiError(400, 'Uploaded image file is empty.');
  }

  const creds = getCloudinaryCredentials();
  if (
    cloudinary.config().cloud_name !== creds.cloud_name ||
    cloudinary.config().api_key !== creds.api_key ||
    cloudinary.config().api_secret !== creds.api_secret
  ) {
    cloudinary.config(creds);
  }

  const uploadOptions = { ...options, disable_promises: true };
  const preset = getUploadPreset();
  if (preset && !uploadOptions.upload_preset) {
    uploadOptions.upload_preset = preset;
  }

  try {
    const result = await new Promise((resolve, reject) => {
      try {
        const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, res) => {
          if (error) return reject(error);
          if (!res || !res.secure_url) {
            return reject(new Error('Cloudinary returned an empty upload response'));
          }
          resolve(res);
        });
        stream.on('error', reject);
        stream.end(buffer);
      } catch (syncError) {
        reject(syncError);
      }
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const httpCode = Number(err?.http_code || err?.error?.http_code || err?.statusCode || 0);
    const reason = err?.message || err?.error?.message || 'Cloudinary upload failed';
    console.error(
      `[cloudinary] upload failed (http=${httpCode || 'n/a'}):\n${serializeCloudinaryError(err)}`
    );

    if (httpCode === 401 || httpCode === 403) {
      throw new ApiError(
        503,
        `Image upload rejected by Cloudinary (HTTP ${httpCode}). Please verify CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the server.`
      );
    }
    if (httpCode === 400) {
      throw new ApiError(400, `Invalid image upload: ${reason}`);
    }
    throw new ApiError(502, `Image upload failed (${reason}). Please try again or paste an image URL.`);
  }
};

module.exports = {
  cloudinary,
  configureCloudinary,
  isCloudinaryConfigured,
  getMissingCloudinaryVars,
  validateCloudinaryCredentials,
  uploadBufferToCloudinary,
  serializeCloudinaryError,
};
