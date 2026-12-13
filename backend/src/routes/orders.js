import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { parsePagination, validationError } from "../lib/api.js";
import { query, withTransaction } from "../lib/db.js";
import { orderInputSchema } from "../lib/validation.js";

const router = Router();
const MAX_DATABASE_INT = 2_147_483_647;

async function createOrderItems(db, requestedItems, allowInactive) {
  const { rows: products } = await db.query(
    `SELECT * FROM "Product" ${allowInactive ? "" : 'WHERE "isActive" = true'}`,
  );
  const variants = new Map();
  for (const product of products) {
    if (!Array.isArray(product.variants)) continue;
    for (const variant of product.variants) {
      if (variant && typeof variant.id === "string" && (allowInactive || variant.isActive !== false)) {
        variants.set(variant.id, { product, variant });
      }
    }
  }

  const items = [];
  for (const requestedItem of requestedItems) {
    const match = variants.get(requestedItem.variantId);
    if (!match) return { error: `Active product variant not found: ${requestedItem.variantId}` };

    const unitWeightGrams = Number.isSafeInteger(match.variant.weightGrams) && match.variant.weightGrams > 0
      ? match.variant.weightGrams
      : null;
    const itemWeight = unitWeightGrams === null ? null : unitWeightGrams * requestedItem.quantity;
    if (itemWeight !== null && (!Number.isSafeInteger(itemWeight) || itemWeight > MAX_DATABASE_INT)) {
      return { error: "Order total weight exceeds the supported range." };
    }
    const pricePerKgPaise = requestedItem.pricePerKgPaise || 0;
    const totalAmountPaise = itemWeight === null
      ? 0
      : Math.round(itemWeight * pricePerKgPaise / 1000);
    if (!Number.isSafeInteger(totalAmountPaise)) {
      return { error: "Order item amount exceeds the supported range." };
    }
    items.push({
      id: randomUUID(),
      productId: match.product.id,
      variantId: match.variant.id,
      productName: match.product.name,
      masterBagWeightGrams: Number(match.product.masterBagWeightGrams) || 30_000,
      variantLabel: match.variant.label,
      unit: match.variant.unit,
      quantity: requestedItem.quantity,
      pricePerKgPaise,
      totalAmountPaise,
      unitWeightGrams,
      totalWeightGrams: itemWeight,
    });
  }

  const totalWeightGrams = items.reduce((sum, item) => sum + (item.totalWeightGrams || 0), 0);
  if (!Number.isSafeInteger(totalWeightGrams) || totalWeightGrams > MAX_DATABASE_INT) {
    return { error: "Order total weight exceeds the supported range." };
  }
  return { items, totalWeightGrams };
}

async function getOrder(db, id) {
  const { rows: [order] } = await db.query(`SELECT o.*, row_to_json(s) AS shop
    FROM "Order" o JOIN "Shop" s ON s.id = o."shopId" WHERE o.id = $1`, [id]);
  return order;
}

router.get("/", async (request, response) => {
  const pagination = parsePagination(request, response);
  if (!pagination) return;

  const filters = [];
  const values = [];
  if (request.query.shopId !== undefined) {
    const shopId = z.string().uuid().safeParse(request.query.shopId);
    if (!shopId.success) return response.status(400).json({ error: "shopId must be a valid UUID." });
    values.push(shopId.data);
    filters.push(`o."shopId" = $${values.length}`);
  }
  for (const [parameter, operator] of [["from", ">="], ["to", "<="]]) {
    const value = request.query[parameter];
    if (value !== undefined) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        return response.status(400).json({ error: `${parameter} must be a valid date.` });
      }
      values.push(date);
      filters.push(`o."orderDate" ${operator} $${values.length}::date`);
    }
  }
  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const dataValues = [...values, pagination.take, pagination.skip];
  const [data, total] = await Promise.all([
    query(`SELECT o.*, row_to_json(s) AS shop FROM "Order" o
      JOIN "Shop" s ON s.id = o."shopId" ${where}
      ORDER BY o."orderDate" DESC, o."createdAt" DESC
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, dataValues),
    query(`SELECT count(*)::int AS total FROM "Order" o ${where}`, values),
  ]);
  return response.json({
    data: data.rows,
    pagination: { limit: pagination.take, offset: pagination.skip, total: total.rows[0].total },
  });
});

router.post("/", async (request, response) => {
  const result = orderInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);
  const input = result.data;

  const outcome = await withTransaction(async (client) => {
    const { rows: [shop] } = await client.query('SELECT * FROM "Shop" WHERE id = $1', [input.shopId]);
    if (!shop || !shop.isActive) return { error: "Shop not found or inactive." };
    const itemResult = await createOrderItems(client, input.items, false);
    if (itemResult.error) return itemResult;
    const { rows: [inserted] } = await client.query(`INSERT INTO "Order"
      (id, "shopId", "orderDate", notes, items, "totalWeightGrams", "updatedAt")
      VALUES ($1, $2, $3, $4, $5::jsonb, $6, now()) RETURNING id`,
    [randomUUID(), input.shopId, input.orderDate, input.notes || null,
      JSON.stringify(itemResult.items), itemResult.totalWeightGrams]);
    return { order: await getOrder(client, inserted.id) };
  });
  if (outcome.error) return response.status(400).json({ error: outcome.error });
  return response.status(201).json({ data: outcome.order });
});

router.patch("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "Order ID must be a valid UUID." });
  const result = orderInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);
  const input = result.data;

  const outcome = await withTransaction(async (client) => {
    const { rows: [existing] } = await client.query('SELECT * FROM "Order" WHERE id = $1 FOR UPDATE', [id.data]);
    if (!existing) return { notFound: true };
    const { rows: [shop] } = await client.query('SELECT * FROM "Shop" WHERE id = $1', [input.shopId]);
    if (!shop || (!shop.isActive && shop.id !== existing.shopId)) return { error: "Choose an active shop." };
    const itemResult = await createOrderItems(client, input.items, true);
    if (itemResult.error) return itemResult;
    await client.query(`UPDATE "Order" SET "shopId" = $2, "orderDate" = $3,
      notes = $4, items = $5::jsonb, "totalWeightGrams" = $6, "updatedAt" = now() WHERE id = $1`,
    [id.data, input.shopId, input.orderDate, input.notes || null,
      JSON.stringify(itemResult.items), itemResult.totalWeightGrams]);
    return { order: await getOrder(client, id.data) };
  });
  if (outcome.notFound) return response.status(404).json({ error: "Order not found." });
  if (outcome.error) return response.status(400).json({ error: outcome.error });
  return response.json({ data: outcome.order });
});

router.delete("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "Order ID must be a valid UUID." });
  const { rowCount } = await query('DELETE FROM "Order" WHERE id = $1', [id.data]);
  if (rowCount === 0) return response.status(404).json({ error: "Order not found." });
  return response.status(204).end();
});

export default router;
