import { z } from "zod";
import {
  emailSchema,
  phoneSchema,
  imageUrlSchema,
  nullable,
} from "../../utils/validators.js";

export const registerSchema = z.object({
  orgName: z.string().trim().min(2, "Organization name is too short").max(120),
  email: emailSchema,
  phone: phoneSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/\d/, "Password must contain a number"),
  logoUrl: nullable(imageUrlSchema),
  description: z.string().trim().max(1000).optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(72),
});
