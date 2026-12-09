import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { parsePagination, validationError } from "../lib/api.js";
import { getLocalSystemUser } from "../lib/system-user.js";
import { prisma } from "../lib/prisma.js";
import {
  orderInputSchema,
  whatsappStatusSchema,
} from "../lib/validation.js";

const router = Router();
const MAX_DATABASE_INT = 2_147_483_647;

async function createOrderItems(requestedItems, allowInactive) {
  const products = await prisma.product.findMany(
    allowInactive ? {} : { where: { isActive: true } },
  );
  const variants = new Map();
  for (const product of products) {
    if (!Array.isArray(product.variants)) continue;
    for (const variant of product.variants) {
      if (
        variant &&
        typeof variant.id === "string" &&
        (allowInactive || variant.isActive !== false)
      ) {
        variants.set(variant.id, { product, variant });
      }
    }
  }

  const items = [];
  for (const requestedItem of requestedItems) {
    const match = variants.get(requestedItem.variantId);
    if (!match) {
      return { error: `Active product variant not found: ${requestedItem.variantId}` };
    }

    const unitWeightGrams =
      Number.isSafeInteger(match.variant.weightGrams) && match.variant.weightGrams > 0
        ? match.variant.weightGrams
        : null;
    const itemWeight =
      unitWeightGrams === null ? null : unitWeightGrams * requestedItem.quantity;
    if (itemWeight !== null && (!Number.isSafeInteger(itemWeight) || itemWeight > MAX_DATABASE_INT)) {
      return { error: "Order total weight exceeds the supported range." };
    }

    items.push({
      id: randomUUID(),
      productId: match.product.id,
      variantId: match.variant.id,
      productName: match.product.name,
      variantLabel: match.variant.label,
      unit: match.variant.unit,
      quantity: requestedItem.quantity,
      unitWeightGrams,
      totalWeightGrams: itemWeight,
    });
  }

  const totalWeightGrams = items.reduce(
    (total, item) => total + (item.totalWeightGrams || 0),
    0,
  );
  if (!Number.isSafeInteger(totalWeightGrams) || totalWeightGrams > MAX_DATABASE_INT) {
    return { error: "Order total weight exceeds the supported range." };
  }
  return { items, totalWeightGrams };
}

function orderInclude() {
  return {
    shop: true,
    createdBy: { select: { id: true, name: true, email: true, role: true } },
  };
}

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
      include: orderInclude(),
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
  const [shop, user] = await Promise.all([
    prisma.shop.findUnique({ where: { id: input.shopId } }),
    input.createdById
      ? prisma.user.findUnique({ where: { id: input.createdById } })
      : getLocalSystemUser(),
  ]);
  if (!shop || !shop.isActive) {
    return response.status(400).json({ error: "Shop not found or inactive." });
  }
  if (!user || !user.isActive) {
    return response.status(400).json({ error: "Creating user not found or inactive." });
  }

  const resultItems = await createOrderItems(input.items, false);
  if (resultItems.error) return response.status(400).json({ error: resultItems.error });

  const order = await prisma.order.create({
    data: {
      shopId: input.shopId,
      orderDate: input.orderDate,
      status: input.status || "PENDING",
      notes: input.notes || null,
      createdById: user.id,
      items: resultItems.items,
      totalWeightGrams: resultItems.totalWeightGrams,
    },
    include: orderInclude(),
  });

  return response.status(201).json({ data: order });
});

router.patch("/:id/whatsapp", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "Order ID must be a valid UUID." });

  const result = whatsappStatusSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const existing = await prisma.order.findUnique({ where: { id: id.data } });
  if (!existing) return response.status(404).json({ error: "Order not found." });

  const order = await prisma.order.update({
    where: { id: id.data },
    data: { whatsappStatus: result.data.whatsappStatus },
    include: orderInclude(),
  });
  return response.json({ data: order });
});

router.patch("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "Order ID must be a valid UUID." });

  const result = orderInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const input = result.data;
  const existing = await prisma.order.findUnique({ where: { id: id.data } });
  if (!existing) return response.status(404).json({ error: "Order not found." });

  const [shop, user] = await Promise.all([
    prisma.shop.findUnique({ where: { id: input.shopId } }),
    prisma.user.findUnique({
      where: { id: input.createdById || existing.createdById },
    }),
  ]);
  if (!shop || (!shop.isActive && shop.id !== existing.shopId)) {
    return response.status(400).json({ error: "Choose an active shop." });
  }
  if (!user || !user.isActive) {
    return response.status(400).json({ error: "Creating user not found or inactive." });
  }

  const resultItems = await createOrderItems(input.items, true);
  if (resultItems.error) return response.status(400).json({ error: resultItems.error });

  const order = await prisma.order.update({
    where: { id: id.data },
    data: {
      shopId: input.shopId,
      orderDate: input.orderDate,
      status: input.status || existing.status,
      notes: input.notes || null,
      items: resultItems.items,
      totalWeightGrams: resultItems.totalWeightGrams,
    },
    include: orderInclude(),
  });
  return response.json({ data: order });
});

router.delete("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "Order ID must be a valid UUID." });

  const existing = await prisma.order.findUnique({ where: { id: id.data } });
  if (!existing) return response.status(404).json({ error: "Order not found." });

  await prisma.order.delete({ where: { id: id.data } });
  return response.status(204).end();
});

export default router;
