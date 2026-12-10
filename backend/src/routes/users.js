import { Router } from "express";
import { z } from "zod";
import { parsePagination, validationError } from "../lib/api.js";
import { hashPassword } from "../lib/password.js";
import { prisma } from "../lib/prisma.js";
import {
  userInputSchema,
  userPasswordResetSchema,
  userStatusUpdateSchema,
} from "../lib/validation.js";

const router = Router();

router.get("/", async (request, response) => {
  const pagination = parsePagination(request, response);
  if (!pagination) return;

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where: { role: "USER" },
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
    prisma.user.count({ where: { role: "USER" } }),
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

router.patch("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "User ID must be a valid UUID." });

  const result = userStatusUpdateSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const update = await prisma.user.updateMany({
    where: { id: id.data, role: "USER" },
    data: result.data,
  });
  if (update.count === 0) return response.status(404).json({ error: "User not found." });

  const user = await prisma.user.findUnique({
    where: { id: id.data },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });
  return response.json({ data: user });
});

router.patch("/:id/password", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "User ID must be a valid UUID." });

  const result = userPasswordResetSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const passwordHash = await hashPassword(result.data.password);
  const update = await prisma.user.updateMany({
    where: { id: id.data, role: "USER" },
    data: { passwordHash },
  });
  if (update.count === 0) return response.status(404).json({ error: "User not found." });

  return response.json({ data: { id: id.data, passwordReset: true } });
});

export default router;
