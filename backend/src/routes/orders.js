import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { parsePagination, validationError } from "../lib/api.js";
import { prisma } from "../lib/prisma.js";
import { orderInputSchema } from "../lib/validation.js";

const router = Router();

router.get("/", async (request, response) => {
  const pagination = parsePagination(request, response);
  if (!pagination) return;

  const where = {};
  if (request.query.shopId !== undefined) {
    const shopId = z.string().uuid().safeParse(request.query.shopId);
    if (!shopId.success) {
      return response.status(400).json({ error: "shopId must be a valid UUID." });
    }
    where.shopId = shopId.data;
  }

  for (const [parameter, operator] of [["from", "gte"], ["to", "lte"]]) {
    const value = request.query[parameter];
    if (value !== undefined) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        return response.status(400).json({ error: `${parameter} must be a valid date.` });
      }
      where.orderDate = { ...where.orderDate, [operator]: date };
    }
  }

  const [data, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        shop: true,
        createdBy: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: [{ orderDate: "desc" }, { createdAt: "desc" }],
      take: pagination.take,
      skip: pagination.skip,
    }),
    prisma.order.count({ where }),
  ]);

  return response.json({
    data,
    pagination: { limit: pagination.take, offset: pagination.skip, total },
  });
});

router.post("/", async (request, response) => {
  const result = orderInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const input = result.data;
  const [shop, user, products] = await Promise.all([
    prisma.shop.findUnique({ where: { id: input.shopId } }),
    prisma.user.findUnique({ where: { id: input.createdById } }),
    prisma.product.findMany({ where: { isActive: true } }),
  ]);

  if (!shop || !shop.isActive) {
    return response.status(400).json({ error: "Shop not found or inactive." });
  }
  if (!user || !user.isActive) {
    return response.status(400).json({ error: "Creating user not found or inactive." });
  }

  const variants = new Map();
  for (const product of products) {
    if (!Array.isArray(product.variants)) continue;
    for (const variant of product.variants) {
      if (variant && typeof variant.id === "string" && variant.isActive !== false) {
        variants.set(variant.id, { product, variant });
      }
    }
  }

  const items = [];
  for (const requestedItem of input.items) {
    const match = variants.get(requestedItem.variantId);
    if (!match) {
      return response.status(400).json({
        error: `Active product variant not found: ${requestedItem.variantId}`,
      });
    }

    const unitWeightGrams =
      Number.isSafeInteger(match.variant.weightGrams) && match.variant.weightGrams > 0
        ? match.variant.weightGrams
        : null;
    items.push({
      id: randomUUID(),
      productId: match.product.id,
      variantId: match.variant.id,
      productName: match.product.name,
      variantLabel: match.variant.label,
      unit: match.variant.unit,
      quantity: requestedItem.quantity,
      unitWeightGrams,
      totalWeightGrams:
        unitWeightGrams === null ? null : unitWeightGrams * requestedItem.quantity,
    });
  }

  const totalWeightGrams = items.reduce(
    (total, item) => total + (item.totalWeightGrams || 0),
    0,
  );
  const order = await prisma.order.create({
    data: {
      shopId: input.shopId,
      orderDate: input.orderDate,
      notes: input.notes,
      createdById: input.createdById,
      items,
      totalWeightGrams,
    },
    include: {
      shop: true,
      createdBy: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  return response.status(201).json({ data: order });
});

export default router;
