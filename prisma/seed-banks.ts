// prisma/seed-banks.ts
import "dotenv/config";  

import { prisma } from "../src/lib/prisma";

const banks = [
  { name: "البنك الأهلي المصري", code: "NBE" },
  { name: "بنك مصر", code: "BM" },
  { name: "البنك التجاري الدولي (CIB)", code: "CIB" },
  { name: "بنك القاهرة", code: "BDC" },
  { name: "بنك الإسكندرية", code: "ALEX" },
  { name: "مصرف الراجحي", code: "ALRAJHI" },
  { name: "بنك فيصل الإسلامي المصري", code: "FIB" },
  { name: "بنك قطر الوطني الأهلي (QNB)", code: "QNB" },
  { name: "بنك أبوظبي التجاري", code: "ADCB" },
  { name: "البنك العربي الأفريقي الدولي", code: "AAIB" },
];

async function main() {
  console.log("🌱 إضافة البنوك...\n");

  for (const bank of banks) {
    await prisma.bank.upsert({
      where: { name: bank.name },
      update: { code: bank.code },
      create: bank,
    });
    console.log(`  ✓ ${bank.name}`);
  }

  const count = await prisma.bank.count();
  console.log(`\n✅ ${count} بنك في الداتابيز`);
}

main()
  .catch((e) => {
    console.error("❌ خطأ:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });