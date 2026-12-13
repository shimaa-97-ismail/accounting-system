import { NextRequest } from "next/server";
import { financialStatementsService } from "@/services/financial-statements.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const sp = Object.fromEntries(req.nextUrl.searchParams);
    const statement = await financialStatementsService.getIncomeExpenseStatement(sp);
    return successResponse(statement);
  } catch (error) {
    return errorResponse(error);
  }
}