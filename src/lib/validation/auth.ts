import { z } from "zod";

export const signUpSchema = z.object({
  name: z.string().min(2, "Name is required").max(120),
  email: z.string().email("Use a valid email address").max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128)
});

export const signInSchema = z.object({
  email: z.string().email("Use a valid email address"),
  password: z.string().min(1, "Password is required")
});
