import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    await requireUser();
    const { mappings } = await req.json(); // Record<accountId, Category>

    // احذف كل الـ mappings القديمة (fiscalYear = null)
    await prisma.cashFlowAccountMapping.deleteMany({
      where: { fiscalYear: null },
    });

    // أضف الجديدة
    const toCreate = Object.entries(mappings)
      .filter(([_, cat]) => cat) // استبعد الفاضي
      .map(([accountId, category]) => ({
        accountId,
        category: category as any,
        fiscalYear: null,
      }));

    if (toCreate.length > 0) {
      await prisma.cashFlowAccountMapping.createMany({ data: toCreate });
    }

    return successResponse({ saved: toCreate.length });
  } catch (error) {
    return errorResponse(error);
  }
}