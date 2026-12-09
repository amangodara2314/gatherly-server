import multer from "multer";
import { ValidationError } from "../errors/validation.error.js";
import { uploadImageBuffer, deleteImage } from "../utils/cloudinary.js";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 2,
    fields: 40,
    fieldSize: 20 * 1024,
  },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(
        new ValidationError("Only JPEG, PNG or WebP images are allowed"),
      );
    }
    cb(null, true);
  },
});

function looksLikeImage(buf) {
  if (!buf || buf.length < 12) return false;
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  const webp =
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP";
  return jpeg || png || webp;
}

export const acceptImages = (...fieldNames) => {
  const handler = upload.fields(
    fieldNames.map((name) => ({ name, maxCount: 1 })),
  );

  return (req, res, next) =>
    handler(req, res, (error) => {
      if (!error) return next();
      if (error instanceof multer.MulterError) {
        const messages = {
          LIMIT_FILE_SIZE: "Each image must be 2 MB or smaller",
          LIMIT_FILE_COUNT: "Too many files",
          LIMIT_UNEXPECTED_FILE: `Unexpected file field "${error.field}". Allowed: ${fieldNames.join(", ")}`,
        };
        return next(new ValidationError(messages[error.code] ?? error.message));
      }
      next(error);
    });
};

export const storeImages =
  ({ fields, folder }) =>
  async (req, res, next) => {
    req.uploads = {};
    req.uploadedIds = [];

    const entries = Object.entries(req.files ?? {})
      .filter(([field]) => fields[field])
      .map(([field, [file]]) => [field, file]);

    if (entries.length === 0) return next();

    for (const [field, file] of entries) {
      if (!looksLikeImage(file.buffer)) {
        throw new ValidationError(`"${field}" is not a valid image file`);
      }
    }

    const settled = await Promise.allSettled(
      entries.map(([, file]) =>
        uploadImageBuffer(file.buffer, { folder: folder(req) }),
      ),
    );

    const failed = settled.find((r) => r.status === "rejected");
    if (failed) {
      await Promise.allSettled(
        settled
          .filter((r) => r.status === "fulfilled")
          .map((r) => deleteImage(r.value.publicId)),
      );
      throw failed.reason;
    }

    settled.forEach((result, i) => {
      const [field] = entries[i];
      req.uploads[fields[field]] = result.value.url;
      req.uploadedIds.push(result.value.publicId);
    });

    next();
  };

export async function cleanupUploadsOnError(err, req, res, next) {
  if (req.uploadedIds?.length) {
    await Promise.allSettled(req.uploadedIds.map(deleteImage));
  }
  next(err);
}
