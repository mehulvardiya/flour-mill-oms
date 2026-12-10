import { Router } from "express";
import { validationError } from "../lib/api.js";
import { verifyPassword } from "../lib/password.js";
import { query } from "../lib/db.js";
import { loginInputSchema } from "../lib/validation.js";

const router = Router();

router.post("/login", async (request, response) => {
  const result = loginInputSchema.safeParse(request.body);
  if (!result.success) return validationError(response, result.error);

  const { email, password } = result.data;
  const { rows: [user] } = await query('SELECT * FROM "User" WHERE email = $1', [email]);
  if (
    !user ||
    !user.isActive ||
    !(await verifyPassword(password, user.passwordHash))
  ) {
    return response.status(401).json({ error: "Username or password is incorrect." });
  }

  return response.json({
    data: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

export default router;
