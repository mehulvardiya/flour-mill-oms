import { randomUUID } from "node:crypto";
import { Router } from "express";
import { parsePagination, validationError } from "../lib/api.js";
import { prisma } from "../lib/prisma.js";
import { productInputSchema } from "../lib/validation.js";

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

export default router;
