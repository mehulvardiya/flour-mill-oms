import { randomBytes } from "node:crypto";
import { prisma } from "./prisma.js";
import { hashPassword } from "./password.js";

const LOCAL_USER_EMAIL = "local-oms@purvik.invalid";

export async function getLocalSystemUser() {
  const existing = await prisma.user.findUnique({ where: { email: LOCAL_USER_EMAIL } });
  if (existing) return existing;

  const passwordHash = await hashPassword(randomBytes(32).toString("base64url"));
  return prisma.user.upsert({
    where: { email: LOCAL_USER_EMAIL },
    update: {},
    create: {
      name: "Local OMS",
      email: LOCAL_USER_EMAIL,
      passwordHash,
      role: "USER",
    },
  });
}
