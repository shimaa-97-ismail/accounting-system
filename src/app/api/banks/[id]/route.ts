// src/app/api/banks/[id]/route.ts
import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";

type P = { params: Promise<{ id: string }> };


export async function PATCH(req: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    const body = await req.json();

    const bank = await prisma.bank.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name }),
        ...(body.code !== undefined && { code: body.code }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
      },
    });

    return successResponse(bank);
  } catch (error) {
    return errorResponse(error);
  }
}
export async function DELETE(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;

    // تحقق: هل البنك مستخدم؟
    const bankAccountsCount = await prisma.bankAccount.count({
      where: { bankId: id },
    });
    const projectAccountsCount = await prisma.projectBankAccount.count({
      where: { bankId: id },
    });

    if (bankAccountsCount > 0 || projectAccountsCount > 0) {
      return errorResponse(
        new Error("لا يمكن حذف بنك مستخدم — يمكن إيقافه بدلاً من ذلك")
      );
    }

    await prisma.bank.delete({ where: { id } });
    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}