import { z } from "zod";

export const periodTypeSchema = z.enum([
  "YEAR", "H1", "H2",
  "Q1", "Q2", "Q3", "Q4",
  "M1", "M2", "M3", "M4", "M5", "M6",
  "M7", "M8", "M9", "M10", "M11", "M12",
]);
export const incomeExpenseParamsSchema = z.object({
  fiscalYear: z.coerce.number().int().min(2000).max(2100),
  periodType: periodTypeSchema,
  projectId: z.string().optional(),
});

export const trialBalanceParamsSchema = z.object({
  fiscalYear: z.coerce.number().int().min(2000).max(2100),
  periodType: periodTypeSchema,
  projectId: z.string().optional(),
  includeZero: z.coerce.boolean().optional().default(false),
})

export const balanceSheetParamsSchema = z.object({
  fiscalYear: z.coerce.number().int().min(2000).max(2100),
  periodType:  periodTypeSchema,
  projectId: z.string().optional(),
  includeZero: z.coerce.boolean().optional().default(false),
});

export const cashFlowParamsSchema = z.object({
  fiscalYear: z.coerce.number().int().min(2000).max(2100),
  periodType: periodTypeSchema,
  projectId: z.string().optional(),
});


export type IncomeExpenseParams = z.infer<typeof incomeExpenseParamsSchema>;

export type TrialBalanceParams = z.infer<typeof trialBalanceParamsSchema>;

export type CashFlowParams = z.infer<typeof cashFlowParamsSchema>;