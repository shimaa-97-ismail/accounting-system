import { UserRepository } from "@/repositories/user.repository";
import bcrypt from "bcryptjs";
import { CreateUserInput, SafeUser } from "@/types"; // 👈 استيراد الأنواع

export class UserService {
  static async getAllUsers(): Promise<SafeUser[]> {
    return UserRepository.findAll();
  }

  static async createUser(data: CreateUserInput): Promise<SafeUser> {
    // 1. التحقق من عدم التكرار
    const existing = await UserRepository.findByEmail(data.email);
    if (existing) throw new Error("البريد الإلكتروني مستخدم بالفعل");

    // 2. تشفير كلمة المرور
    const password = data.password || "Rekaz@2026"; 
    const passwordHash = await bcrypt.hash(password, 10);

    // 3. الحفظ (نستخدم الأنواع هنا)
    const createData = {
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      jobTitle: data.jobTitle,
      phone: data.phone,
      image: data.image,
    };
    
    return UserRepository.create(createData);
  }

  static async updateUser(id: string, data: any): Promise<SafeUser> {
    if (data.password) {
      data.passwordHash = await bcrypt.hash(data.password, 10);
      delete data.password;
    }
    return UserRepository.update(id, data);
  }

  static async deleteUser(id: string) {
    return UserRepository.delete(id);
  }
}