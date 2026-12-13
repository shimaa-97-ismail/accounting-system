import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateProjectSchema } from "@/lib/validations/project.schema";
import { auth } from "@/auth";

// ============ GET: جلب مشروع واحد ============
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        manager: { select: { name: true } },
        accountant: { select: { name: true } },
        accountCharts: true,
        bankAccounts: true, // إذا كان الجدول موجوداً
      },
    });

    if (!project) {
      return NextResponse.json({ error: "المشروع غير موجود" }, { status: 404 });
    }

    return NextResponse.json(project);
  } catch (error: any) {
    console.error("GET project error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
// ============ PATCH: تحديث مشروع ============
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
    }

    const body = await req.json();
    
    // فصل accountChartIds عن باقي البيانات
    const { accountChartIds, ...rawData } = body;

    // 👇 بناء كائن التحديث بشكل نظيف
    const updateData: any = {};
    
    // 1. الحقول النصية (إذا كانت موجودة، نحدثها)
    const textFields = ["name", "code", "category", "fiscalYear", "status", "description", "managerId", "accountantId"];
    textFields.forEach(field => {
      if (rawData[field] !== undefined && rawData[field] !== null) {
        updateData[field] = rawData[field];
      }
    });

    // 2. الميزانية
    if (rawData.budget !== undefined && rawData.budget !== "") {
      updateData.budget = Number(rawData.budget);
    }

    // 3. 👇 التواريخ (التعديل هنا)
    // إذا كان التاريخ غير موجود أو فارغ، لا نضيفه إلى updateData إطلاقاً
    // هذا يعني أن Prisma سيتجاهله ويترك القيمة القديمة في قاعدة البيانات
    if (rawData.startDate && rawData.startDate.trim() !== "") {
      updateData.startDate = new Date(rawData.startDate);
    }

    if (rawData.endDate && rawData.endDate.trim() !== "") {
      updateData.endDate = new Date(rawData.endDate);
    }

    // 4. شجرة الحسابات
    if (accountChartIds !== undefined) {
      updateData.accountCharts = {
        set: accountChartIds.map((accId: string) => ({ id: accId })),
      };
    }

    // 5. تنفيذ التحديث
    const project = await prisma.project.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(project);
  } catch (error: any) {
    console.error("PATCH project error:", error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

// ============ DELETE: حذف مشروع ============
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user || !["SUPER_ADMIN", "ADMIN"].includes(session.user.role as string)) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }

    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}