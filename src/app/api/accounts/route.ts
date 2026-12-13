import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { createAccountSchema } from "@/lib/validations/account";

// ============ GET ============
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    const accounts = await prisma.accountChart.findMany({
      orderBy: { code: "asc" },
      include: {
        parent: { select: { id: true, code: true, name: true } },
        children: { select: { id: true, code: true, name: true } },
      },
    });

    return NextResponse.json(accounts);
  } catch (error: any) {
    console.error("[GET /api/accounts]", error);
    return NextResponse.json(
      { error: error.message || "خطأ في جلب الحسابات" },
      { status: 500 }
    );
  }
}

// ============ POST ============
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (
      !session?.user ||
      !["SUPER_ADMIN","ADMIN", "ORG_ADMIN", "FINANCIAL_MANAGER"].includes(
        session.user.role as string
      )
    ) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = createAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { parentId, openingBalance, ...rest } = parsed.data;

    // ✅ استخدام accountChart مش account
    const account = await prisma.$transaction(async (tx) => {
      // 1) تحقق من كود فريد
      const existing = await tx.accountChart.findUnique({
        where: { code: rest.code },
      });
      if (existing) throw new Error("كود الحساب مستخدم بالفعل");

      // 2) حساب الـ level + التحقق من الأب
      let level = 1;
      if (parentId) {
        const parent = await tx.accountChart.findUnique({
          where: { id: parentId },
          select: { level: true, type: true },
        });
        if (!parent) throw new Error("الحساب الأب غير موجود");
        if (parent.type !== rest.type) {
          throw new Error("نوع الحساب يجب أن يطابق نوع الحساب الأب");
        }
        level = parent.level + 1;
      }

      // 3) إنشاء الحساب
      const created = await tx.accountChart.create({
        data: {
          ...rest,
          parentId: parentId ?? null,
          openingBalance: openingBalance ?? 0,
          level,
          isLeaf: true,
        },
      });

      // 4) تحديث الأب (لم يعد طرفياً)
      if (parentId) {
        await tx.accountChart.update({
          where: { id: parentId },
          data: { isLeaf: false },
        });
      }

      return created;
    });

    return NextResponse.json(account, { status: 201 });
  } catch (error: any) {
    console.error("[POST /api/accounts]", error);
    return NextResponse.json(
      { error: error.message || "خطأ في إنشاء الحساب" },
      { status: 400 }
    );
  }
}