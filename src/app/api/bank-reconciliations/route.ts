import { NextRequest } from "next/server";
import { bankReconciliationService } from "@/services/bank-reconciliation.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const sp = Object.fromEntries(req.nextUrl.searchParams);
    const list = await bankReconciliationService.list({
      accountId: sp.accountId as string | undefined,
      fiscalYear: sp.fiscalYear ? Number(sp.fiscalYear) : undefined,
    });
    return successResponse(list);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const created = await bankReconciliationService.create(body, user.id);
    return successResponse(created, 201);
  } catch (error) {
    return errorResponse(error);
  }
}