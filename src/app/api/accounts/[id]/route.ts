import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { updateAccountSchema } from "@/lib/validations/account";

type Params = { params: Promise<{ id: string }> };

// ============ GET (حساب واحد) ============
export async function GET(_: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    const account = await prisma.accountChart.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
      },
    });

    if (!account) {
      return NextResponse.json({ error: "الحساب غير موجود" }, { status: 404 });
    }

    return NextResponse.json(account);
  } catch (error: any) {
    console.error("[GET /api/accounts/:id]", error);
    return NextResponse.json(
      { error: error.message || "خطأ في جلب الحساب" },
      { status: 500 }
    );
  }
}

// ============ PATCH ============
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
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
    const parsed = updateAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const account = await prisma.$transaction(async (tx) => {
      const current = await tx.accountChart.findUnique({
        where: { id },
        include: { children: { select: { id: true } } },
      });
      if (!current) throw new Error("الحساب غير موجود");

      // تحقق من كود فريد لو بيتغير
      if (parsed.data.code && parsed.data.code !== current.code) {
        const dup = await tx.accountChart.findUnique({
          where: { code: parsed.data.code },
        });
        if (dup) throw new Error("كود الحساب مستخدم من حساب آخر");
      }

      // منع تغيير النوع لو له أبناء
      if (
        parsed.data.type &&
        parsed.data.type !== current.type &&
        current.children.length > 0
      ) {
        throw new Error("لا يمكن تغيير نوع حساب له فروع");
      }

      return tx.accountChart.update({
        where: { id },
        data: parsed.data,
      });
    });

    return NextResponse.json(account);
  } catch (error: any) {
    console.error("[PATCH /api/accounts/:id]", error);
    return NextResponse.json(
      { error: error.message || "خطأ في تحديث الحساب" },
      { status: 400 }
    );
  }
}

// ============ DELETE ============
export async function DELETE(_: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const session = await auth();
    if (
      !session?.user ||
      !["SUPER_ADMIN","ADMIN", "ORG_ADMIN"].includes(session.user.role as string)
    ) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }

    await prisma.$transaction(async (tx) => {
      const account = await tx.accountChart.findUnique({ where: { id } });
      if (!account) throw new Error("الحساب غير موجود");

      // امنع الحذف لو له أبناء
      const childrenCount = await tx.accountChart.count({
        where: { parentId: id },
      });
      if (childrenCount > 0) {
        throw new Error("لا يمكن حذف حساب يحتوي على فروع");
      }

      // ✅ امنع الحذف لو مستخدم في قيود يومية
      const linesCount = await tx.journalEntryLine.count({
        where: { accountId: id },
      });
      if (linesCount > 0) {
        throw new Error("لا يمكن حذف حساب مرتبط بقيود يومية");
      }

      await tx.accountChart.delete({ where: { id } });

      // تحديث الأب لو لسه له أبناء
      if (account.parentId) {
        const siblingsLeft = await tx.accountChart.count({
          where: { parentId: account.parentId },
        });
        if (siblingsLeft === 0) {
          await tx.accountChart.update({
            where: { id: account.parentId },
            data: { isLeaf: true },
          });
        }
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[DELETE /api/accounts/:id]", error);
    return NextResponse.json(
      { error: error.message || "خطأ في حذف الحساب" },
      { status: 400 }
    );
  }
}