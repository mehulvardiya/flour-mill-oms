import { Router } from "express";
import { query } from "../lib/db.js";

const router = Router();

router.get("/", async (_request, response) => {
  const [shops, products, orders] = await Promise.all([
    query('SELECT * FROM "Shop" ORDER BY name ASC'),
    query('SELECT * FROM "Product" ORDER BY name ASC'),
    query(`SELECT o.*, row_to_json(s) AS shop FROM "Order" o
      JOIN "Shop" s ON s.id = o."shopId"
      ORDER BY o."orderDate" DESC, o."createdAt" DESC`),
  ]).then((results) => results.map((result) => result.rows));

  return response.json({ data: { shops, products, orders } });
});

export default router;
