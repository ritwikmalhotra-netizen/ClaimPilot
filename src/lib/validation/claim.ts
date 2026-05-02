import { z } from "zod";

export const resolutionSchema = z.enum(["repair", "replacement", "refund", "service_visit", "other"]);

export const newClaimSchema = z.object({
  productName: z.string().min(2, "Product name is required").max(120),
  brand: z.string().min(2, "Brand/company is required").max(120),
  brandSupportEmail: z
    .preprocess((value) => (value === "" ? null : value), z.string().email("Enter a valid support email").max(160).optional().nullable()),
  category: z.string().min(2, "Category is required").max(80),
  purchaseDate: z.coerce.date(),
  warrantyDurationMonths: z
    .preprocess((value) => (value === "" ? undefined : value), z.coerce.number().int().min(1).max(120).optional())
    .transform((value) => value ?? null),
  invoiceNumber: z.string().max(120).optional().nullable(),
  issueDescription: z.string().min(20, "Describe the issue in at least 20 characters").max(2500),
  preferredResolution: resolutionSchema,
  sellerPlatform: z.string().max(160).optional().nullable(),
  serviceCenterResponse: z.string().max(2500).optional().nullable()
});

export type NewClaimInput = z.infer<typeof newClaimSchema>;

export const planSchema = z.object({
  tier: z.enum(["FREE", "PREMIUM", "PRO"])
});
