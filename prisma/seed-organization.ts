// prisma/seed-organization.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  const existing = await prisma.organization.findFirst();
  if (existing) {
    console.log("✓ المنظمة موجودة بالفعل");
    return;
  }

  const org = await prisma.organization.create({
    data: {
      name: "جمعية رُؤى",
      shortName: "رؤى",
      description: "تمكين الفئات الأكثر احتياجاً وتحقيق التنمية المستدامة",
      city: "قنا",
      governorate: "قنا",
      foundedYear: 2005,
      registrationNumber: "10842 / 2019",
      taxNumber: "302-817-492",
      isActive: true,
    },
  });

  console.log("✅ المنظمة أُنشئت:", org.name);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());