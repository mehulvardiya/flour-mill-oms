import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { parsePagination, validationError } from "../lib/api.js";
import { prisma } from "../lib/prisma.js";
import { productInputSchema, productUpdateSchema } from "../lib/validation.js";

const router = Router();

router.get("/", async (request, response) => {
  const pagination = parsePagination(request, response);
  if (!pagination) return;

  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const where = search
    ? { name: { contains: search, mode: "insensitive" } }
    : {};
  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { name: "asc" },
      take: pagination.take,
      skip: pagination.skip,
    }),
    prisma.product.count({ where }),
  ]);

  return response.json({
    data,
    pagination: { limit: pagination.take, offset: pagination.skip, total },
  });
});

router.post("/", async (request, response) => {
  const result = productInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const input = result.data;
  const product = await prisma.product.create({
    data: {
      name: input.name,
      description: input.description,
      isActive: input.isActive,
      variants: input.variants.map((variant) => ({
        id: randomUUID(),
        ...variant,
      })),
    },
  });

  return response.status(201).json({ data: product });
});

router.patch("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "Product ID must be a valid UUID." });

  const result = productUpdateSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const product = await prisma.product.update({
    where: { id: id.data },
    data: result.data,
  }).catch((error) => {
    if (error.code === "P2025") return null;
    throw error;
  });
  if (!product) return response.status(404).json({ error: "Product not found." });
  return response.json({ data: product });
});

export default router;
