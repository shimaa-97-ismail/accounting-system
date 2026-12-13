import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import { revalidatePath } from "next/cache";

type Row = {
  code?: string;
  name?: string;
  type?: string;
  nature?: string;
  parentCode?: string;
};

const VALID_TYPES = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"];
const VALID_NATURES = ["DEBIT", "CREDIT"];

export async function POST(req: NextRequest) {
  try {
    await requireUser();

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const mode = (formData.get("mode") as string) || "merge";   // merge | replace

    if (!file) {
      return NextResponse.json({ ok: false, error: "لا يوجد ملف" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const workbook = XLSX.read(bytes, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Row>(sheet);

    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "الملف فاضي" }, { status: 400 });
    }

    // ============ 1. التحقق من البيانات ============
    const errors: string[] = [];
    const codes = new Set<string>();
    const parsedRows: Array<{
      code: string;
      name: string;
      type: string;
      nature: string;
      parentCode: string | null;
    }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // +2 لأن الصف 1 هو الـ header

      const code = String(row.code ?? "").trim();
      const name = String(row.name ?? "").trim();
      const type = String(row.type ?? "").trim().toUpperCase();
      const nature = String(row.nature ?? "").trim().toUpperCase();
      const parentCode = String(row.parentCode ?? "").trim() || null;

      // تحقق
      if (!code) {
        errors.push(`صف ${rowNum}: الكود مطلوب`);
        continue;
      }
      if (!name) {
        errors.push(`صف ${rowNum}: الاسم مطلوب`);
        continue;
      }
      if (!VALID_TYPES.includes(type)) {
        errors.push(`صف ${rowNum}: نوع غير صالح (${type}). المسموح: ${VALID_TYPES.join(", ")}`);
        continue;
      }
      if (!VALID_NATURES.includes(nature)) {
        errors.push(`صف ${rowNum}: طبيعة غير صالحة (${nature}). المسموح: ${VALID_NATURES.join(", ")}`);
        continue;
      }
      if (codes.has(code)) {
        errors.push(`صف ${rowNum}: الكود مكرر (${code})`);
        continue;
      }

      codes.add(code);
      parsedRows.push({ code, name, type, nature, parentCode });
    }

    // التحقق من وجود الآباء
    for (let i = 0; i < parsedRows.length; i++) {
      const row = parsedRows[i];
      if (row.parentCode && !codes.has(row.parentCode)) {
        errors.push(`صف ${i + 2}: الأب "${row.parentCode}" غير موجود في الملف`);
      }
    }

    if (errors.length > 0) {
      return NextResponse.json({
        ok: false,
        error: "أخطاء في الملف",
        errors,
      }, { status: 400 });
    }

    // ============ 2. الترتيب حسب المستوى (يبدأ من الجذور) ============
    // الجذور أولاً، ثم أبناؤها، وهكذا
    const sorted: typeof parsedRows = [];
    const added = new Set<string>();
    let hasProgress = true;

    while (hasProgress) {
      hasProgress = false;
      for (const row of parsedRows) {
        if (added.has(row.code)) continue;
        // لو الجذر، أو الأب مضاف
        if (!row.parentCode || added.has(row.parentCode)) {
          sorted.push(row);
          added.add(row.code);
          hasProgress = true;
        }
      }
    }

    // ============ 3. الحفظ في الداتابيز ============
    const result = await prisma.$transaction(async (tx) => {
      // ✅ mode = "replace": امسح كل الحسابات القديمة (لو مفيش قيود)
      if (mode === "replace") {
        const linkedEntries = await tx.journalEntryLine.count();
        if (linkedEntries > 0) {
          throw new Error("لا يمكن الحذف: فيه قيود مرتبطة بالحسابات");
        }
        await tx.accountChart.deleteMany({});
      }

      let created = 0;
      let updated = 0;
      const codeToId = new Map<string, string>();

      // جلب الحسابات الموجودة
      if (mode === "merge") {
        const existing = await tx.accountChart.findMany({
          select: { id: true, code: true },
        });
        for (const acc of existing) {
          codeToId.set(acc.code, acc.id);
        }
      }

      // إضافة/تحديث
      for (const row of sorted) {
        const parentId = row.parentCode ? codeToId.get(row.parentCode) ?? null : null;
        const parentLevel = parentId
          ? (await tx.accountChart.findUnique({
              where: { id: parentId },
              select: { level: true },
            }))?.level ?? 0
          : 0;
        const level = parentId ? parentLevel + 1 : 1;

        if (codeToId.has(row.code)) {
          // تحديث
          const existingId = codeToId.get(row.code)!;
          await tx.accountChart.update({
            where: { id: existingId },
            data: {
              name: row.name,
              type: row.type as any,
              nature: row.nature as any,
              parentId,
              level,
              isActive: true,
            },
          });
          updated++;
        } else {
          // إنشاء
          const newAcc = await tx.accountChart.create({
            data: {
              code: row.code,
              name: row.name,
              type: row.type as any,
              nature: row.nature as any,
              parentId,
              level,
              isLeaf: true,
              isActive: true,
            },
          });
          codeToId.set(row.code, newAcc.id);
          created++;
        }

        // تحديث الأب: isLeaf = false
        if (parentId) {
          await tx.accountChart.update({
            where: { id: parentId },
            data: { isLeaf: false },
          });
        }
      }

      return { created, updated, total: sorted.length };
    });

    revalidatePath("/accounts");

    return NextResponse.json({
      ok: true,
      message: `تم استيراد ${result.created} حساب جديد، وتحديث ${result.updated} حساب`,
      ...result,
    });
  } catch (e: any) {
    console.error("[import accounts]", e);
    return NextResponse.json({
      ok: false,
      error: e.message || "خطأ في الاستيراد",
    }, { status: 500 });
  }
}