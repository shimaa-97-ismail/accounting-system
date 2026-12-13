"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { AppError } from "@/lib/error";
import { revalidatePath } from "next/cache";

function toResult(error: unknown) {
  if (error instanceof AppError) return { ok: false as const, error: error.message };
  console.error(error);
  return { ok: false as const, error: "خطأ داخلي" };
}

export async function suspendBankAccountAction(id: string, formData: FormData) {
  try {
    await requireUser();
    await prisma.bankAccount.update({
      where: { id },
      data: { status: "SUSPENDED" },
    });
    revalidatePath(`/bank-accounts/${id}`);
    revalidatePath("/bank-accounts");
    return { ok: true as const, data: { status: "SUSPENDED" } };
  } catch (e) {
    return toResult(e);
  }
}

export async function activateBankAccountAction(id: string, formData: FormData) {
  try {
    await requireUser();
    await prisma.bankAccount.update({
      where: { id },
      data: { status: "ACTIVE" },
    });
    revalidatePath(`/bank-accounts/${id}`);
    revalidatePath("/bank-accounts");
    return { ok: true as const, data: { status: "ACTIVE" } };
  } catch (e) {
    return toResult(e);
  }
}