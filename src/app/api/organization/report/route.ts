import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export async function GET(req: NextRequest) {
  try {
    await requireUser();

    const now = new Date();
    const currentFiscalYear =
      now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
    const fyStart = new Date(currentFiscalYear, 6, 1);
    const fyEnd = new Date(currentFiscalYear + 1, 5, 30, 23, 59, 59);

    const org = await prisma.organization.findFirst();

    const [expenseMovements, revenueMovements, projects] = await Promise.all([
      prisma.journalEntryLine.groupBy({
        by: ["accountId"],
        where: {
          journalEntry: { status: "POSTED", date: { gte: fyStart, lte: fyEnd } },
          account: { type: "EXPENSE" },
        },
        _sum: { amount: true },
      }),
      prisma.journalEntryLine.groupBy({
        by: ["accountId"],
        where: {
          journalEntry: { status: "POSTED", date: { gte: fyStart, lte: fyEnd } },
          account: { type: "REVENUE" },
        },
        _sum: { amount: true },
      }),
      prisma.project.findMany(),
    ]);

    const totalExpenses = expenseMovements.reduce(
      (s, m) => s + Number(m._sum.amount ?? 0),
      0
    );
    const totalRevenue = revenueMovements.reduce(
      (s, m) => s + Number(m._sum.amount ?? 0),
      0
    );
    const netSurplus = totalRevenue - totalExpenses;

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    doc.setFontSize(20);
    doc.text(org?.name || "المنظمة", 105, 20, { align: "center" });

    doc.setFontSize(14);
    doc.text(
      `التقرير المالي - السنة المالية ${currentFiscalYear}/${currentFiscalYear + 1}`,
      105,
      30,
      { align: "center" }
    );

    autoTable(doc, {
      startY: 40,
      head: [["البند", "المبلغ (ج.م)"]],
      body: [
        ["إجمالي الإيرادات", totalRevenue.toFixed(2)],
        ["إجمالي المصروفات", totalExpenses.toFixed(2)],
        ["صافي الفائض", netSurplus.toFixed(2)],
      ],
      styles: { font: "helvetica", fontSize: 11 },
    });

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      head: [["اسم المشروع", "الكود", "الميزانية"]],
      body: projects.map((p) => [p.name, p.code, Number(p.budget).toFixed(2)]),
      styles: { font: "helvetica", fontSize: 10 },
    });

    doc.setFontSize(9);
    doc.text(
      `تاريخ التقرير: ${new Date().toLocaleDateString("ar-EG")}`,
      105,
      285,
      { align: "center" }
    );

    const pdfBuffer = Buffer.from(doc.output("arraybuffer"));

    return new NextResponse(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="financial-report-${currentFiscalYear}.pdf"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}