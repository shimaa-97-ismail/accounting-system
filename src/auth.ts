import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig, // ← نأخذ الإعدادات الخفيفة
    secret: process.env.AUTH_SECRET,
  adapter: PrismaAdapter(prisma), // ← Prisma هنا فقط (Node.js)
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = z
          .object({ email: z.string().email(), password: z.string().min(6) })
          .safeParse(credentials);

        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.isActive) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          jobTitle: user.jobTitle,
          image: user.image,
        };
      },
    }),
  ],
 callbacks: {
    ...authConfig.callbacks,

    // ✅ override — يقرأ الدور الحقيقي من DB في كل طلب
    async jwt({ token, user, trigger, session }) {
      // 1. عند تسجيل الدخول
      if (user) {
        token.id = user.id;
        (token as any).role = (user as any).role;
        (token as any).jobTitle = (user as any).jobTitle;
      }

      // 2. عند update() يدوي
      if (trigger === "update" && session) {
        if (session.role) (token as any).role = session.role;
      }

      // 3. ✅ اقرأ من DB — يضمن إن الدور دايم محدث
      if (token.id) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            select: { role: true, jobTitle: true, isActive: true, name: true },
          });

          if (!dbUser || !dbUser.isActive) return null;

          (token as any).role = dbUser.role;
          (token as any).jobTitle = dbUser.jobTitle;
          token.name = dbUser.name;
          token.email = dbUser.email;
        } catch (err) {
          console.error("[auth.jwt] DB read failed:", err);
        }
      }

      return token;
    },
  },
});