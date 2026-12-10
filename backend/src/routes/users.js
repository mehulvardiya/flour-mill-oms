import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { parsePagination, validationError } from "../lib/api.js";
import { hashPassword } from "../lib/password.js";
import { query } from "../lib/db.js";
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
    query(`SELECT id, name, email, role, "isActive", "createdAt" FROM "User"
      WHERE role = 'USER' ORDER BY "createdAt" DESC LIMIT $1 OFFSET $2`, [pagination.take, pagination.skip]),
    query(`SELECT count(*)::int AS total FROM "User" WHERE role = 'USER'`),
  ]);

  return response.json({
    data: data.rows,
    pagination: { limit: pagination.take, offset: pagination.skip, total: total.rows[0].total },
  });
});

router.post("/", async (request, response) => {
  const result = userInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const { password, ...userData } = result.data;
  const { rows: [user] } = await query(`INSERT INTO "User" (id, name, email, "passwordHash", role, "updatedAt")
    VALUES ($1, $2, $3, $4, $5, now()) RETURNING id, name, email, role, "isActive", "createdAt"`,
  [randomUUID(), userData.name, userData.email, await hashPassword(password), userData.role]);

  return response.status(201).json({ data: user });
});

router.patch("/:id", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "User ID must be a valid UUID." });

  const result = userStatusUpdateSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const { rows: [user] } = await query(`UPDATE "User" SET "isActive" = $2, "updatedAt" = now()
    WHERE id = $1 AND role = 'USER'
    RETURNING id, name, email, role, "isActive", "createdAt"`, [id.data, result.data.isActive]);
  if (!user) return response.status(404).json({ error: "User not found." });
  return response.json({ data: user });
});

router.patch("/:id/password", async (request, response) => {
  const id = z.string().uuid().safeParse(request.params.id);
  if (!id.success) return response.status(400).json({ error: "User ID must be a valid UUID." });

  const result = userPasswordResetSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const passwordHash = await hashPassword(result.data.password);
  const { rowCount } = await query(`UPDATE "User" SET "passwordHash" = $2, "updatedAt" = now()
    WHERE id = $1 AND role = 'USER'`, [id.data, passwordHash]);
  if (rowCount === 0) return response.status(404).json({ error: "User not found." });

  return response.json({ data: { id: id.data, passwordReset: true } });
});

export default router;
