// lib/auth-guard.ts
import { auth } from "@/auth";
import { AppError } from "./error";

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new AppError("غير مصرح", "UNAUTHORIZED", 401);
  }
  return session.user;
}