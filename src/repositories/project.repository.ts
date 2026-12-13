import { prisma } from "@/lib/prisma";

export class ProjectRepository {
  static async findAll() {
    return prisma.project.findMany({
      include: {
        manager: { select: { name: true } },
        accountant: { select: { name: true } },
        accountCharts: { select: { id: true, name: true, code: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static async findById(id: string) {
    return prisma.project.findUnique({
      where: { id },
      include: {
        manager: true,
        accountant: true,
        accountCharts: true,
      },
    });
  }

  static async findByCode(code: string) {
    return prisma.project.findUnique({ where: { code } });
  }

  static async create(data: any) {
    return prisma.project.create({ data });
  }

  static async update(id: string, data: any) {
    return prisma.project.update({ where: { id }, data });
  }

  static async delete(id: string) {
    return prisma.project.delete({ where: { id } });
  }
}