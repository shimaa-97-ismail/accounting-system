import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'
import 'dotenv/config'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  const adminEmail = "admin@rekaz.com"
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } })

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("Admin@123456", 10)
    
    await prisma.user.create({
      data: {
        name: "المدير العام",
        email: adminEmail,
        passwordHash,
        role: "SUPER_ADMIN",
        jobTitle: "مدير النظام",
      }
    })
    console.log("✅ تم إنشاء مستخدم Admin بنجاح:")
    console.log("📧 Email: admin@rekaz.com")
    console.log("🔑 Password: Admin@123456")
  } else {
    console.log("ℹ️ مستخدم Admin موجود بالفعل.")
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })