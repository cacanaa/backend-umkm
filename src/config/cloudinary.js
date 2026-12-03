require('dotenv').config();
const cloudinary = require('cloudinary').v2;

const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
const uploadPreset = (process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();

const hasSignedCredentials = Boolean(cloudName && apiKey && apiSecret);
const hasUnsignedPreset = Boolean(cloudName && uploadPreset);
const isCloudinaryConfigured = hasSignedCredentials || hasUnsignedPreset;

if (hasSignedCredentials) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

function uploadBufferToStream(fileBuffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(fileBuffer);
  });
}

async function uploadWithUnsignedPreset(file, folder) {
  const form = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype || 'application/octet-stream' });
  form.append('file', blob, file.originalname || 'upload.jpg');
  form.append('upload_preset', uploadPreset);
  if (folder) form.append('folder', folder);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'Gagal mengupload gambar ke Cloudinary');
  }

  return data;
}

async function uploadImage(file, folder = 'mercaa') {
  if (!file || !file.buffer) {
    const err = new Error('File gambar tidak valid');
    err.statusCode = 400;
    throw err;
  }

  if (!isCloudinaryConfigured) {
    const err = new Error('Konfigurasi Cloudinary belum lengkap di environment variable');
    err.statusCode = 500;
    throw err;
  }

  const result = hasSignedCredentials
    ? await uploadBufferToStream(file.buffer, folder)
    : await uploadWithUnsignedPreset(file, folder);

  return {
    image_url: result.secure_url,
    public_id: result.public_id,
    provider: 'cloudinary',
  };
}

module.exports = {
  cloudinary,
  uploadImage,
  isCloudinaryConfigured,
};
