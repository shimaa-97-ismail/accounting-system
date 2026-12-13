import { NextRequest } from "next/server";
import { bankReconciliationService } from "@/services/bank-reconciliation.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    await requireUser();
    const body = await req.json();
    const preview = await bankReconciliationService.preview(body);
    return successResponse(preview);
  } catch (error) {
    return errorResponse(error);
  }
}