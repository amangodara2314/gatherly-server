import { z } from "zod";

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const emailSchema = z
  .email("Enter a valid email address")
  .trim()
  .toLowerCase()
  .max(254);

export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\+?\d{7,15}$/, "Enter a valid phone number"));

export const httpUrlSchema = z
  .url("Enter a valid URL")
  .max(500)
  .refine(
    (value) => /^https?:\/\//i.test(value),
    "URL must start with http:// or https://",
  );

export const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    try {
      const url = new URL(value);
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      return (
        url.protocol === "https:" &&
        url.hostname === "res.cloudinary.com" &&
        (!cloudName || url.pathname.startsWith(`/${cloudName}/`))
      );
    } catch {
      return false;
    }
  }, "Image must be uploaded through the app");

export const nullable = (schema) =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    schema.nullable().optional(),
  );
