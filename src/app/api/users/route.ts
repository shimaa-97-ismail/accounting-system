import { NextResponse } from "next/server";
import { UserService } from "@/services/user.service";
import { createUserSchema } from "@/lib/validations/user.schema";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    // 1. التحقق من الصلاحيات
    const session = await auth();
    if (!session || !["SUPER_ADMIN", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }

    // 2. التحقق من البيانات (Zod)
    const body = await req.json();
    const result = createUserSchema.safeParse(body);
    
    if (!result.success) {
      return NextResponse.json({ error: result.error.issues[0].message }, { status: 400 });
    }

    // 3. استدعاء الخدمة
    const newUser = await UserService.createUser(result.data);
    
    return NextResponse.json(newUser, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });

    const users = await UserService.getAllUsers();
    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}