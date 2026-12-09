import { z } from "zod";
import { isValidIndianMobileNumber } from "@purvik-gold/shared/phone";

const phoneNumber = z
  .string()
  .trim()
  .refine(
    isValidIndianMobileNumber,
    "Use 10 digits starting with 6-9; +91 or a leading 0 is also accepted.",
  );

export const shopInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  ownerName: z.string().trim().min(2).max(120),
  mobileNumber: phoneNumber,
  whatsappNumber: phoneNumber.optional().or(z.literal("")),
  address: z.string().trim().min(5).max(500),
  registrationDate: z.coerce.date(),
  isActive: z.boolean().default(true),
});

export const productVariantInputSchema = z.object({
  label: z.string().trim().min(1).max(100),
  weightGrams: z.number().int().positive().nullable(),
  unit: z.string().trim().min(1).max(30),
  isActive: z.boolean().default(true),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
  variants: z.array(productVariantInputSchema).min(1),
});

export const shopUpdateSchema = z.object({
  isActive: z.boolean(),
}).strict();

export const productUpdateSchema = z.object({
  isActive: z.boolean(),
}).strict();

export const whatsappStatusSchema = z.object({
  whatsappStatus: z.enum(["NOT_SENT", "OPENED", "SENT", "DELIVERED", "READ", "FAILED"]),
}).strict();

export const userInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  role: z.enum(["ADMIN", "USER"]).default("USER"),
});

export const loginInputSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const orderInputSchema = z.object({
  shopId: z.string().uuid(),
  createdById: z.string().uuid().optional(),
  orderDate: z.coerce.date(),
  notes: z.string().trim().max(1000).optional(),
  status: z.enum(["PENDING", "CONFIRMED", "FULFILLED", "CANCELLED"]).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});
