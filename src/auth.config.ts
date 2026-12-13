import type { NextAuthConfig } from "next-auth";

// ⚠️ هذا الملف لا يجب أن يستورد Prisma أو bcrypt
// لأن الـ Middleware يستخدمه ويعمل على Edge Runtime
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  providers: [], // الـ Providers تُضاف في auth.ts الكامل
  callbacks: {
    // نسمح بمرور الطلبات ونتحقق منها في الـ middleware
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isAuthRoute = nextUrl.pathname.startsWith("/login");
      const isApiAuthRoute = nextUrl.pathname.startsWith("/api/auth");

      if (isApiAuthRoute) return true;

      if (!isLoggedIn && !isAuthRoute) {
        return false; // يُعيد توجيه تلقائياً إلى /login
      }

      if (isLoggedIn && isAuthRoute) {
        return Response.redirect(new URL("/", nextUrl));
      }

      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role; 
        token.jobTitle = (user as any).jobTitle;
           token.name = user.name;
      token.email = user.email;
      // token.picture = user.image;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
  (session.user as any).role = token.role;
      (session.user as any).jobTitle = token.jobTitle;
      
      session.user.name = token.name ?? session.user.name;
      session.user.email = token.email ?? session.user.email;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;