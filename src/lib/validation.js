import { z } from "zod";

export function normalizeIndianMobileNumber(value) {
  const input = value.trim();
  if (!/^\+?[\d\s()-]+$/.test(input)) return null;

  const digits = input.replace(/\D/g, "");
  let localNumber;

  if (input.startsWith("+")) {
    if (digits.length !== 12 || !digits.startsWith("91")) return null;
    localNumber = digits.slice(2);
  } else if (digits.length === 10) {
    localNumber = digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    localNumber = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    localNumber = digits.slice(2);
  } else {
    return null;
  }

  return /^[6-9]\d{9}$/.test(localNumber) ? localNumber : null;
}

export function isValidIndianMobileNumber(value) {
  return normalizeIndianMobileNumber(value) !== null;
}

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

export const orderInputSchema = z.object({
  shopId: z.string().uuid(),
  orderDate: z.coerce.date(),
  notes: z.string().trim().max(1000).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});
