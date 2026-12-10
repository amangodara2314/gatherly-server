import { z } from "zod";
import { emailSchema, phoneSchema } from "../../utils/validators.js";

// register
export const registerUserSchema = z.object({
  orgName: z
    .string("Organization name must be a string")
    .trim()
    .min(2, "Organization name is too short")
    .max(120, "Organization name is too long"),
  email: emailSchema,
  phone: phoneSchema,
  password: z
    .string("Password must be a string")
    .min(8, "Password must be at least 8 characters")
    .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/\d/, "Password must contain a number"),
  description: z.string().trim().max(1000).optional(),
});

export const registerUserRequest = z.object({ body: registerUserSchema });

// login

export const loginUserSchema = z.object({
  email: emailSchema,
  password: z
    .string("Password must be a string")
    .min(1, "Password is required")
    .max(128),
});

export const loginUserRequest = z.object({ body: loginUserSchema });
