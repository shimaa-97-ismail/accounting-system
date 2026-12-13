// src/app/api/banks/route.ts
import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { z } from "zod";


const createBankSchema = z.object({
  name: z.string().min(2, "اسم البنك مطلوب"),
  code: z.string().optional().nullable(),
});

export async function GET() {
  try {
     await requireUser();
    const banks = await prisma.bank.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
    return successResponse(banks);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireUser();
    const body = await req.json();
    const parsed = createBankSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error);
    }

    // تحقق من التكرار
    const existing = await prisma.bank.findUnique({
      where: { name: parsed.data.name },
    });
    if (existing) {
      return errorResponse(new Error("البنك موجود بالفعل"));
    }

    const bank = await prisma.bank.create({
      data: {
        name: parsed.data.name,
        code: parsed.data.code || null,
      },
    });

    return successResponse(bank, 201);
  } catch (error) {
    return errorResponse(error);
  }
}