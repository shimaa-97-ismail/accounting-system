import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";

const createBankAccountSchema = z.object({
  accountName: z.string().min(2, "اسم الحساب مطلوب"),
  bankName: z.string().min(2, "اسم البنك مطلوب"),
  branchName: z.string().optional(),
  accountNumber: z.string().min(1, "رقم الحساب مطلوب"),
  iban: z.string().optional(),
  currency: z.enum(["EGP", "SAR", "USD"]).default("EGP"),
  status: z.enum(["ACTIVE", "PENDING", "SUSPENDED"]).default("ACTIVE"),
  chartAccountId: z.string().optional(),
});

type P = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id: projectId } = await params;

    const body = await req.json();
    const parsed = createBankAccountSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error);
    }

    // تأكد من وجود المشروع
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });
    if (!project) {
      return errorResponse(new Error("المشروع غير موجود"));
    }

    // ✅ إنشاء الحساب البنكي
    const bankAccount = await prisma.projectBankAccount.create({
      data: {
        projectId,
        accountName: parsed.data.accountName,
        bankName: parsed.data.bankName,
        branchName: parsed.data.branchName,
        accountNumber: parsed.data.accountNumber,
        iban: parsed.data.iban,
        currency: parsed.data.currency,
        status: parsed.data.status,
        chartAccountId: parsed.data.chartAccountId,
        balance: 0,
      },
      include: {
        chartAccount: { select: { id: true, code: true, name: true } },
      },
    });

    return successResponse(bankAccount, 201);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id: projectId } = await params;

    const accounts = await prisma.projectBankAccount.findMany({
      where: { projectId },
      include: {
        chartAccount: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return successResponse(accounts);
  } catch (error) {
    return errorResponse(error);
  }
}