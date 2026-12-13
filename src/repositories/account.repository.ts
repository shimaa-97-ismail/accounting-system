import { prisma } from "@/lib/prisma";

export class AccountChartRepository {
//   static async findAll() {
//     return prisma.accountChart.findMany({
//       orderBy: { code: "asc" },
//     });
//   }
static async findAll() {
  console.log("Prisma Keys:", Object.keys(prisma)); // 👈 اطبع كل الجداول التي يعرفها Prisma
  return prisma.accountChart.findMany({
    orderBy: { code: "asc" },
    include: {
        parent: { select: { id: true, code: true, name: true } },
        children: { select: { id: true, code: true, name: true } },
      },
  });
}
  static async findByCode(code: string) {
    return prisma.accountChart.findUnique({ where: { code } });
  }

  static async findById(id: string) {
    return prisma.accountChart.findUnique({
      where: { id },
      include: { children: true, parent: true },
    });
  }

  static async countChildren(parentId: string) {
    return prisma.accountChart.count({ where: { parentId } });
  }

  static async create(data: any) {
    return prisma.accountChart.create({ data });
  }

  static async update(id: string, data: any) {
    return prisma.accountChart.update({ where: { id }, data });
  }

  static async delete(id: string) {
    return prisma.accountChart.delete({ where: { id } });
  }
}