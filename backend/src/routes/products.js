import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { parsePagination, validationError } from "../lib/api.js";
import { query } from "../lib/db.js";
import { productInputSchema, productUpdateSchema } from "../lib/validation.js";

const router = Router();

router.get("/", async (request, response) => {
  const pagination = parsePagination(request, response);
  if (!pagination) return;

  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const pattern = search ? `%${search}%` : null;
  const [data, total] = await Promise.all([
    query(`SELECT * FROM "Product" WHERE ($1::text IS NULL OR name ILIKE $1)
      ORDER BY name ASC LIMIT $2 OFFSET $3`, [pattern, pagination.take, pagination.skip]),
    query('SELECT count(*)::int AS total FROM "Product" WHERE ($1::text IS NULL OR name ILIKE $1)', [pattern]),
  ]);

  return response.json({
    data: data.rows,
    pagination: { limit: pagination.take, offset: pagination.skip, total: total.rows[0].total },
  });
});

router.post("/", async (request, response) => {
  const result = productInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const input = result.data;
  const variants = input.variants.map((variant) => ({ id: randomUUID(), ...variant }));
  const { rows: [product] } = await query(`INSERT INTO "Product"
    (id, name, "category", "variety", company, description, "isActive", "masterBagWeightGrams", variants, "updatedAt")
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, now()) RETURNING *`,
  [randomUUID(), input.name, input.category, input.variety, input.company, input.description ?? null,
    input.isActive, input.masterBagWeightGrams, JSON.stringify(variants)]);

  return response.status(201).json({ data: product });
});

router.patch("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "Product ID must be a valid UUID." });

  const result = productUpdateSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const { rows: [product] } = await query(`UPDATE "Product"
    SET "isActive" = COALESCE($2, "isActive"),
        "masterBagWeightGrams" = COALESCE($3, "masterBagWeightGrams"),
        "updatedAt" = now()
    WHERE id = $1 RETURNING *`,
  [id.data, result.data.isActive ?? null, result.data.masterBagWeightGrams ?? null]);
  if (!product) return response.status(404).json({ error: "Product not found." });
  return response.json({ data: product });
});

export default router;
