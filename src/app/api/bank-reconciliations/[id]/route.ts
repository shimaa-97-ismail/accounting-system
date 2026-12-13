import { NextRequest } from "next/server";
import { bankReconciliationService } from "@/services/bank-reconciliation.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type P = { params: Promise<{ id: string }> };

export async function GET(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    return successResponse(await bankReconciliationService.getById(id));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_: NextRequest, { params }: P) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await bankReconciliationService.delete(id, user.id);
    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}