const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
const uploadPreset = (process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();

const hasSignedCredentials = Boolean(cloudName && apiKey && apiSecret);
const hasUnsignedPreset = Boolean(cloudName && uploadPreset);

if (hasSignedCredentials) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
}

async function uploadImage(file, folder = 'mercaa', req = null) {
  if (hasSignedCredentials) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
        },
        (error, res) => {
          if (error) return reject(error);
          return resolve(res);
        }
      );
      stream.end(file.buffer);
    });

    return {
      image_url: result.secure_url,
      public_id: result.public_id,
      provider: 'cloudinary',
    };
  }

  if (hasUnsignedPreset) {
    const form = new FormData();
    const blob = new Blob([file.buffer], { type: file.mimetype || 'image/jpeg' });
    form.append('file', blob, file.originalname || 'upload.jpg');
    form.append('upload_preset', uploadPreset);
    if (folder) form.append('folder', folder);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: form,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Gagal upload ke Cloudinary');
    }

    return {
      image_url: data.secure_url,
      public_id: data.public_id,
      provider: 'cloudinary',
    };
  }

  // Fallback jika API Key/Secret Cloudinary belum diisi di .env
  const uploadDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const safeName = `${Date.now()}-${(file.originalname || 'image.jpg').replace(/\s+/g, '_')}`;
  fs.writeFileSync(path.join(uploadDir, safeName), file.buffer);

  const hostUrl = req ? `${req.protocol}://${req.get('host')}` : 'http://localhost:5000';
  return {
    image_url: `${hostUrl}/uploads/${safeName}`,
    public_id: safeName,
    provider: 'local_fallback',
    warning: 'Isi CLOUDINARY_API_KEY & CLOUDINARY_API_SECRET di back/end/.env agar upload tersimpan langsung ke Cloudinary.',
  };
}

module.exports = {
  cloudinary,
  uploadImage,
  isCloudinaryConfigured: hasSignedCredentials || hasUnsignedPreset,
};

