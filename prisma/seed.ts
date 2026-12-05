// Fills in starting data. Safe to run many times: it never overwrites
// anything the owner has already changed.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from "../src/lib/defaults";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  await db.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, ...DEFAULT_SETTINGS },
    update: {},
  });

  if ((await db.category.count()) === 0) {
    await db.category.createMany({
      data: DEFAULT_CATEGORIES.map((c, i) => ({ ...c, sortOrder: i })),
    });
  }
  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
