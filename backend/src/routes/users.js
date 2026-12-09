import { Router } from "express";
import { parsePagination, validationError } from "../lib/api.js";
import { hashPassword } from "../lib/password.js";
import { prisma } from "../lib/prisma.js";
import { userInputSchema } from "../lib/validation.js";

const router = Router();

router.get("/", async (request, response) => {
  const pagination = parsePagination(request, response);
  if (!pagination) return;

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: pagination.take,
      skip: pagination.skip,
    }),
    prisma.user.count(),
  ]);

  return response.json({
    data,
    pagination: { limit: pagination.take, offset: pagination.skip, total },
  });
});

router.post("/", async (request, response) => {
  const result = userInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const { password, ...userData } = result.data;
  const user = await prisma.user.create({
    data: {
      ...userData,
      passwordHash: await hashPassword(password),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return response.status(201).json({ data: user });
});

export default router;
