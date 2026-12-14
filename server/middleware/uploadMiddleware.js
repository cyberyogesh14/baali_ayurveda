const multer = require('multer');
const path = require('path');
const ApiError = require('../services/ApiError');

/**
 * Uploads are held in memory, not written to disk.
 *
 * Every uploaded file is immediately streamed to Cloudinary, avoiding extra
 * temp-file disk I/O and cleanup overhead under concurrent uploads.
 */
const storage = multer.memoryStorage();

const ALLOWED_EXT_RE = /\.(jpe?g|jfif|png|gif|webp|avif)$/i;
const ALLOWED_MIME_RE = /^image\/(jpe?g|pjpeg|png|gif|webp|avif)$/i;

const fileFilter = (req, file, cb) => {
  const extname = ALLOWED_EXT_RE.test(path.extname(file.originalname || '').toLowerCase());
  const mimetype = ALLOWED_MIME_RE.test(String(file.mimetype || ''));

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new ApiError(400, 'Only image files (jpg, png, gif, webp, avif) are allowed'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
});

module.exports = upload;
