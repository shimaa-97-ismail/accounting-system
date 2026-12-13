"use server";

import { financialStatementsService } from "@/services/financial-statements.service";
import { requireUser } from "@/lib/auth-guard";
import { AppError } from "@/lib/error";

export async function getIncomeExpenseStatementAction(params: unknown) {
  try {
    await requireUser();
    const data = await financialStatementsService.getIncomeExpenseStatement(params);
    return { ok: true, data };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, error: error.message };
    }
    console.error(error);
    return { ok: false, error: "خطأ داخلي" };
  }
}

export async function getTrialBalanceAction(params: unknown) {
  try {
    await requireUser();
    const data = await financialStatementsService.getTrialBalance(params);
    return { ok: true as const, data };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false as const, error: error.message };
    }
    console.error(error);
    return { ok: false as const, error: "خطأ داخلي" };
  }
}

export async function getBalanceSheetAction(params: unknown) {
  try {
    await requireUser();
    const data = await financialStatementsService.getBalanceSheet(params);
    return { ok: true as const, data };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false as const, error: error.message };
    }
    console.error(error);
    return { ok: false as const, error: "خطأ داخلي" };
  }
}