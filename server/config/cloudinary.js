const cloudinary = require('cloudinary').v2;

const getCloudinaryCredentials = () => ({
  cloud_name: String(process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  api_key: String(process.env.CLOUDINARY_API_KEY || '').trim(),
  api_secret: String(process.env.CLOUDINARY_API_SECRET || '').trim(),
});

const isCloudinaryConfigured = () => {
  const { cloud_name, api_key, api_secret } = getCloudinaryCredentials();
  return Boolean(cloud_name && api_key && api_secret);
};

const configureCloudinary = () => {
  if (isCloudinaryConfigured()) {
    cloudinary.config(getCloudinaryCredentials());
    console.log('Cloudinary configured');
    return true;
  }
  console.warn('Cloudinary not configured - image uploads will be disabled');
  return false;
};

module.exports = { cloudinary, configureCloudinary, isCloudinaryConfigured };
