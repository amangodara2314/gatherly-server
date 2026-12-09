import cloudinary from "../config/cloudinary.config.js";
import { AppError } from "../errors/app.error.js";

export function uploadImageBuffer(buffer, { folder }) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        allowed_formats: ["jpg", "png", "webp"],
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          console.error("Cloudinary upload failed:", error);
          return reject(new AppError("Image upload failed", 502));
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });
}

export async function deleteImage(publicId) {
  try {
    await cloudinary.uploader.destroy(publicId, { invalidate: true });
  } catch (error) {
    console.error(`Could not delete image ${publicId}:`, error);
  }
}

export function publicIdFromUrl(url) {
  if (!url) return null;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const match = String(url).match(
    new RegExp(
      `^https://res\\.cloudinary\\.com/${cloud}/image/upload/(?:v\\d+/)?(.+)\\.[a-z0-9]+$`,
      "i",
    ),
  );
  return match ? match[1] : null;
}

export async function deleteImageByUrl(url) {
  const publicId = publicIdFromUrl(url);
  if (publicId) await deleteImage(publicId);
}
