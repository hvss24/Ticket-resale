import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export function ensureCloudinaryConfigured() {
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  if (!cloud_name || !api_key || !api_secret) {
    throw new Error('Cloudinary credentials are missing from server/.env.');
  }
}

export function uploadTicketImage(buffer) {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const upload = cloudinary.uploader.upload_stream(
      {
        folder: 'ticketswap/tickets',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      },
    );

    upload.end(buffer);
  });
}

export function deleteTicketImage(publicId) {
  ensureCloudinaryConfigured();
  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
}

export function ticketImagePreview(publicId) {
  return cloudinary.url(publicId, {
    secure: true,
    resource_type: 'image',
    transformation: [{ effect: 'blur:1000' }],
  });
}
