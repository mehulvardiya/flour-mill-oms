import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("base64url");
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${key.toString("base64url")}`;
}

export async function verifyPassword(password, passwordHash) {
  const [algorithm, salt, encodedKey, ...extra] = String(passwordHash || "").split("$");
  if (algorithm !== "scrypt" || !salt || !encodedKey || extra.length > 0) return false;

  const expectedKey = Buffer.from(encodedKey, "base64url");
  if (expectedKey.length !== 64) return false;

  const actualKey = await scrypt(password, salt, expectedKey.length);
  return timingSafeEqual(actualKey, expectedKey);
}
