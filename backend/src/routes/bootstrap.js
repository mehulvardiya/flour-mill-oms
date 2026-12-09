import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.get("/", async (_request, response) => {
  const [shops, products, orders] = await Promise.all([
    prisma.shop.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { name: "asc" } }),
    prisma.order.findMany({
      include: {
        shop: true,
        createdBy: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: [{ orderDate: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  return response.json({ data: { shops, products, orders } });
});

export default router;
