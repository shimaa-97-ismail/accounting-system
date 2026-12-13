"use server";
import { prisma } from "@/lib/prisma";
import { bankReconciliationService } from "@/services/bank-reconciliation.service";
import { requireUser } from "@/lib/auth-guard";
import { AppError } from "@/lib/error";
import { serializePrisma } from "@/lib/serialize";
import { revalidatePath } from "next/cache";


export async function completeReconciliationAction(id: string, formData: FormData) {
  try {
    await requireUser();
    await prisma.bankReconciliation.update({
      where: { id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });
    revalidatePath(`/bank-reconciliations/${id}`);
    revalidatePath("/bank-reconciliations");
  } catch (e) {
    console.error(e);
  }
}
export async function createReconciliationAction(input: unknown) {
  try {
    const user = await requireUser();
    const data = await bankReconciliationService.create(input, user.id);
    revalidatePath("/bank-reconciliations");
    return { ok: true as const, data: serializePrisma(data) };
  } catch (error) {
    if (error instanceof AppError) return { ok: false as const, error: error.message };
    console.error(error);
    return { ok: false as const, error: "خطأ داخلي" };
  }
}

export async function previewReconciliationAction(input: unknown) {
  try {
    await requireUser();
    const data = await bankReconciliationService.preview(input);
    return { ok: true as const, data };
  } catch (error) {
    if (error instanceof AppError) return { ok: false as const, error: error.message };
    console.error(error);
    return { ok: false as const, error: "خطأ داخلي" };
  }
}

export async function deleteReconciliationAction(id: string) {
  try {
    const user = await requireUser();
    await bankReconciliationService.delete(id, user.id);
    revalidatePath("/bank-reconciliations");
    return { ok: true as const, data: { deleted: true } };
  } catch (error) {
    if (error instanceof AppError) return { ok: false as const, error: error.message };
    console.error(error);
    return { ok: false as const, error: "خطأ داخلي" };
  }
}