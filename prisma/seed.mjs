import { PrismaClient } from "@prisma/client";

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
    const product = await prisma.product.upsert({
      where: { name: entry.name },
      update: {},
      create: { name: entry.name },
    });

    for (const variant of entry.variants) {
      await prisma.productVariant.upsert({
        where: {
          productId_label: { productId: product.id, label: variant.label },
        },
        update: {},
        create: {
          ...variant,
          productId: product.id,
        },
      });
    }
  }

  console.log("Seeded 4 products and their initial packaging options.");
}

main()
  .catch((error) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
