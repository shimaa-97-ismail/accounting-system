"use server";

import { fixedAssetService } from "@/services/fixed-asset.service";
import { requireUser } from "@/lib/auth-guard";
import { AppError } from "@/lib/error";
import { serializePrisma } from "@/lib/serialize";
import { revalidatePath } from "next/cache";

function toResult(error: unknown) {
  if (error instanceof AppError) return { ok: false as const, error: error.message };
  console.error(error);
  return { ok: false as const, error: "خطأ داخلي" };
}

export async function createFixedAssetAction(input: unknown) {
  try {
    const user = await requireUser();
    const data = await fixedAssetService.create(input, user.id);
    revalidatePath("/fixed-assets");
    return { ok: true as const, data: serializePrisma(data) };
  } catch (e) { return toResult(e); }
}

export async function updateFixedAssetAction(id: string, input: unknown) {
  try {
    await requireUser();
    const data = await fixedAssetService.update(id, input);
    revalidatePath("/fixed-assets");
    revalidatePath(`/fixed-assets/${id}`);
    return { ok: true as const, data: serializePrisma(data) };
  } catch (e) { return toResult(e); }
}

export async function deleteFixedAssetAction(id: string) {
  try {
    await requireUser();
    await fixedAssetService.delete(id);
    revalidatePath("/fixed-assets");
    return { ok: true as const, data: { deleted: true } };
  } catch (e) { return toResult(e); }
}

export async function runDepreciationAction(input: unknown) {
  try {
    const user = await requireUser();
    const result = await fixedAssetService.runDepreciation(input, user.id);
    revalidatePath("/fixed-assets");
    revalidatePath("/fixed-assets/depreciation");
    revalidatePath("/journal-entries");
    return { ok: true as const, data: result };
  } catch (e) { return toResult(e); }
}