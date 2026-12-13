import { prisma } from "@/lib/prisma";
import { SafeUser } from "@/types"; // 👈 استيراد النوع

export class UserRepository {
  // جلب كل المستخدمين بدون كلمات المرور
  static async findAll(): Promise<SafeUser[]> {
    return prisma.user.findMany({
      select: {
        id: true, name: true, email: true, role: true,
        jobTitle: true, phone: true, image: true,
        isActive: true, createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // البحث عن مستخدم بالبريد (نحتاج هنا passwordHash للتحقق)
  static async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  // إنشاء مستخدم
  static async create(data: any): Promise<SafeUser> {
    const user = await prisma.user.create({ data });
    // إخفاء كلمة المرور قبل إرجاع البيانات
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  // تحديث مستخدم
  static async update(id: string, data: any): Promise<SafeUser> {
    const user = await prisma.user.update({ where: { id }, data });
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  // حذف مستخدم
  static async delete(id: string) {
    return prisma.user.delete({ where: { id } });
  }
}