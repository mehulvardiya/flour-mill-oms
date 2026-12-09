import { Router } from "express";
import { normalizeIndianMobileNumber } from "@purvik-gold/shared/phone";
import { parsePagination, validationError } from "../lib/api.js";
import { prisma } from "../lib/prisma.js";
import { shopInputSchema } from "../lib/validation.js";

const router = Router();

router.get("/", async (request, response) => {
  const pagination = parsePagination(request, response);
  if (!pagination) return;

  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { ownerName: { contains: search, mode: "insensitive" } },
          { mobileNumber: { contains: search } },
        ],
      }
    : {};
  const [data, total] = await Promise.all([
    prisma.shop.findMany({
      where,
      include: { _count: { select: { orders: true } } },
      orderBy: { name: "asc" },
      take: pagination.take,
      skip: pagination.skip,
    }),
    prisma.shop.count({ where }),
  ]);

  return response.json({
    data,
    pagination: { limit: pagination.take, offset: pagination.skip, total },
  });
});

router.post("/", async (request, response) => {
  const result = shopInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const input = result.data;
  const shop = await prisma.shop.create({
    data: {
      ...input,
      mobileNumber: normalizeIndianMobileNumber(input.mobileNumber),
      whatsappNumber: input.whatsappNumber
        ? normalizeIndianMobileNumber(input.whatsappNumber)
        : null,
    },
  });

  return response.status(201).json({ data: shop });
});

export default router;
