import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateImportRows } from "@/lib/accounts-import";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rows = Array.isArray(body.accounts) ? body.accounts : [];

    const existing = await prisma.account.findMany({ select: { code: true } });
    const existingCodes = new Set(existing.map((a) => a.code));

    const { valid, errors } = validateImportRows(rows, existingCodes);

    return NextResponse.json({
      total: rows.length,
      validCount: valid.length,
      errorCount: errors.length,
      errors,
      // preview لأول 5 صفوف صالحة
      preview: valid.slice(0, 5),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}