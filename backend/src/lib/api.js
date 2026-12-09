import { Prisma } from "@prisma/client";
import { timingSafeEqual } from "node:crypto";

export function requireApiKey(request, response, next) {
  const expectedKey = process.env.OMS_API_KEY;

  if (!expectedKey || expectedKey.length < 32) {
    return response.status(503).json({
      error: "API is not configured. Set OMS_API_KEY to a 32-character secret on the server.",
    });
  }

  const authorization = request.get("authorization") || "";
  const providedKey = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  const expectedBytes = Buffer.from(expectedKey);
  const providedBytes = Buffer.from(providedKey);
  const isAuthorized =
    expectedBytes.length === providedBytes.length &&
    timingSafeEqual(expectedBytes, providedBytes);

  if (!isAuthorized) {
    return response.status(401).json({ error: "Unauthorized" });
  }

  return next();
}

export function parsePagination(request, response) {
  const limitValue = request.query.limit;
  const offsetValue = request.query.offset;
  const take = limitValue === undefined ? 50 : Number(limitValue);
  const skip = offsetValue === undefined ? 0 : Number(offsetValue);

  if (!Number.isSafeInteger(take) || take < 1 || take > 100) {
    response.status(400).json({ error: "limit must be an integer between 1 and 100." });
    return null;
  }

  if (!Number.isSafeInteger(skip) || skip < 0) {
    response.status(400).json({ error: "offset must be a non-negative integer." });
    return null;
  }

  return { take, skip };
}

export function validationError(response, error) {
  return response.status(400).json({
    error: "Validation failed.",
    details: error.flatten(),
  });
}

export function handleApiError(error, request, response, next) {
  if (response.headersSent) return next(error);

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return response.status(409).json({ error: "A record with that value already exists." });
    }

    if (error.code === "P2003") {
      return response.status(400).json({ error: "A related record does not exist." });
    }
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error("Database connection failed:", error.message);
    return response.status(503).json({
      error: "Database unavailable. Check PostgreSQL and DATABASE_URL.",
    });
  }

  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ error: "Request body must be valid JSON." });
  }

  if (error.type === "entity.too.large") {
    return response.status(413).json({ error: "Request body is too large." });
  }

  console.error("API request failed:", error);
  return response.status(500).json({ error: "Internal server error." });
}
