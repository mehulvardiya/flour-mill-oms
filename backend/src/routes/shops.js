import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { normalizeIndianMobileNumber } from "@purvik-gold/shared/phone";
import { parsePagination, validationError } from "../lib/api.js";
import { query } from "../lib/db.js";
import { shopInputSchema, shopUpdateSchema } from "../lib/validation.js";

const router = Router();

router.get("/", async (request, response) => {
  const pagination = parsePagination(request, response);
  if (!pagination) return;

  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const pattern = search ? `%${search}%` : null;
  const [data, total] = await Promise.all([
    query(`SELECT s.*, (SELECT count(*)::int FROM "Order" o WHERE o."shopId" = s.id) AS order_count
      FROM "Shop" s
      WHERE ($1::text IS NULL OR s.name ILIKE $1 OR s."ownerName" ILIKE $1 OR s."mobileNumber" ILIKE $1)
      ORDER BY s.name ASC LIMIT $2 OFFSET $3`, [pattern, pagination.take, pagination.skip]),
    query(`SELECT count(*)::int AS total FROM "Shop" s
      WHERE ($1::text IS NULL OR s.name ILIKE $1 OR s."ownerName" ILIKE $1 OR s."mobileNumber" ILIKE $1)`, [pattern]),
  ]);

  return response.json({
    data: data.rows.map(({ order_count, ...shop }) => ({ ...shop, _count: { orders: order_count } })),
    pagination: { limit: pagination.take, offset: pagination.skip, total: total.rows[0].total },
  });
});

router.post("/", async (request, response) => {
  const result = shopInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const input = result.data;
  const { rows: [shop] } = await query(`INSERT INTO "Shop"
    (id, name, "ownerName", "mobileNumber", address, "registrationDate", "isActive", "updatedAt")
    VALUES ($1, $2, $3, $4, $5, $6, $7, now()) RETURNING *`,
  [randomUUID(), input.name, input.ownerName, normalizeIndianMobileNumber(input.mobileNumber),
    input.address, input.registrationDate, input.isActive]);

  return response.status(201).json({ data: shop });
});

router.patch("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "Shop ID must be a valid UUID." });

  const result = shopUpdateSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const { rows: [shop] } = await query(`UPDATE "Shop" SET "isActive" = $2, "updatedAt" = now()
    WHERE id = $1 RETURNING *`, [id.data, result.data.isActive]);
  if (!shop) return response.status(404).json({ error: "Shop not found." });
  return response.json({ data: shop });
});

export default router;
