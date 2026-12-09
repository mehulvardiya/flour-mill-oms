import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();

const catalog = [
  {
    name: "Aata",
    variants: [
      { label: "5 KG", weightGrams: 5000, unit: "BAG" },
      { label: "30 KG", weightGrams: 30000, unit: "BAG" },
    ],
  },
  {
    name: "Daal",
    variants: [
      { label: "Toor Daal - 1 KG", weightGrams: 1000, unit: "PACKET" },
      { label: "Moong Daal - 1 KG", weightGrams: 1000, unit: "PACKET" },
      { label: "Chana Daal - 1 KG", weightGrams: 1000, unit: "PACKET" },
    ],
  },
  {
    name: "Daliya",
    variants: [
      { label: "400 GM", weightGrams: 400, unit: "PACKET" },
      { label: "500 GM", weightGrams: 500, unit: "PACKET" },
      { label: "1 KG", weightGrams: 1000, unit: "PACKET" },
    ],
  },
  {
    name: "Pooha",
    variants: [
      { label: "500 GM", weightGrams: 500, unit: "PACKET" },
      { label: "1 KG", weightGrams: 1000, unit: "PACKET" },
    ],
  },
];

async function main() {
  for (const entry of catalog) {
    const existing = await prisma.product.findUnique({
      where: { name: entry.name },
    });
    const variants = Array.isArray(existing?.variants) ? existing.variants : [];

    for (const variant of entry.variants) {
      if (!variants.some((saved) => saved.label === variant.label)) {
        variants.push({ id: randomUUID(), ...variant, isActive: true });
      }
    }

    await prisma.product.upsert({
      where: { name: entry.name },
      update: { variants },
      create: { name: entry.name, variants },
    });
  }

  const sampleShop = {
    name: "Shree Ram General Store",
    ownerName: "Ramesh Patel",
    mobileNumber: "9876543210",
    whatsappNumber: "9876543210",
    address: "12, Main Bazaar, Ahmedabad",
  };
  const existingShop = await prisma.shop.findFirst({
    where: { name: sampleShop.name },
  });

  if (!existingShop) {
    await prisma.shop.create({ data: sampleShop });
  }

  console.log("Seeded the product catalog and one sample shop.");
}

main()
  .catch((error) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
