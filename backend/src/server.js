import express from "express";
import { handleApiError, requireApiKey } from "./lib/api.js";
import { pool } from "./lib/db.js";
import { migrateDatabase } from "./lib/migrate.js";
import auth from "./routes/auth.js";
import bootstrap from "./routes/bootstrap.js";
import orders from "./routes/orders.js";
import products from "./routes/products.js";
import shops from "./routes/shops.js";
import users from "./routes/users.js";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required in backend/.env.");
}
if (!process.env.OMS_API_KEY || process.env.OMS_API_KEY.length < 32) {
  throw new Error("OMS_API_KEY must contain at least 32 characters in backend/.env.");
}

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.get("/health", async (_request, response) => {
  await pool.query("SELECT 1");
  return response.json({ status: "ok", database: "connected" });
});

const api = express.Router();
api.use("/auth", auth);
api.use("/bootstrap", bootstrap);
api.use("/shops", shops);
api.use("/products", products);
api.use("/users", users);
api.use("/orders", orders);
app.use("/api", requireApiKey, api);

app.use((_request, response) => {
  return response.status(404).json({ error: "Route not found." });
});
app.use(handleApiError);

const port = Number(process.env.PORT || 4000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

await pool.query("SELECT 1");
await migrateDatabase();

const server = app.listen(port, "127.0.0.1", () => {
  console.log(`Backend API listening at http://127.0.0.1:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  });
}
