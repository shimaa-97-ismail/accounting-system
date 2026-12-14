import { ProjectRepository } from "@/repositories/project.repository";
import {prisma} from  "../lib/prisma"
import { NotFoundError } from "@/lib/error";
export class ProjectService {
  static async getAllProjects() {
    return ProjectRepository.findAll();
  }

  static async createProject(data: any) {
    const existing = await ProjectRepository.findByCode(data.code);
    if (existing) throw new Error("كود المشروع مستخدم بالفعل");

    const { accountChartIds, ...projectData } = data;

    return ProjectRepository.create({
      ...projectData,
      startDate: projectData.startDate ? new Date(projectData.startDate) : null,
      endDate: projectData.endDate ? new Date(projectData.endDate) : null,
      attachments: projectData.attachments || [], 
      // ربط بنود الشجرة
      accountCharts: {
        connect: accountChartIds.map((id: string) => ({ id })),
      },
    });
  }

  static async updateProject(id: string, data: any) {
    const { accountChartIds, ...projectData } = data;
    
    if (projectData.code) {
      const existing = await ProjectRepository.findByCode(projectData.code);
      if (existing && existing.id !== id) throw new Error("كود المشروع مستخدم لمشروع آخر");
    }

    const updateData: any = { ...projectData };
    if (projectData.startDate) updateData.startDate = new Date(projectData.startDate);
    if (projectData.endDate) updateData.endDate = new Date(projectData.endDate);
      if (projectData.attachments !== undefined) {
    updateData.attachments = projectData.attachments;   // ✅
  }
    // تحديث بنود الشجرة
    if (accountChartIds) {
      updateData.accountCharts = {
        set: accountChartIds.map((accId: string) => ({ id: accId })),
      };
    }

    return ProjectRepository.update(id, updateData);
  }

  static async deleteProject(id: string) {
    return ProjectRepository.delete(id);
  }

   static async getDetails(projectId: string) {
    // 1. جلب المشروع
    console.log(projectId)
   const project = await prisma.project.findUnique({
  where: { id: projectId },
  include: {
    manager: { select: { id: true, name: true } },
    accountant: { select: { id: true, name: true } },
    bankAccounts: {
      include: {
        accountChart: { select: { id: true, code: true, name: true } },
        bankAccount: { select: { id: true, name: true, bankName: true } },   // ← هنا مش جوه accountChart
      },
      orderBy: { createdAt: "desc" },
    },
     // ✅ بنود الشجرة المرتبطة بالمشروع
      accountCharts: {
        select: {
          id: true,
          code: true,
          name: true,
          type: true,
          nature: true,
          level: true,
          isLeaf: true,
          parentId: true,
          openingBalance: true,
          debitTotal: true,
          creditTotal: true,
        },
        orderBy: { code: "asc" },
      },
     attachments: {
        include: {
          uploadedBy: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
  }
  });




console.log("[getDetails] project:", project?.id, project?.name);
    if (!project) return null;
const documents = project.attachments;
    // 2. حساب KPI
    const budget = Number(project.budget);

    // المصروفات = مجموع المدين على حسابات المصروفات في قيود المشروع المرحّلة
    const expenseMovements = await prisma.journalEntryLine.groupBy({
      by: ["accountId"],
      where: {
        journalEntry: {
          projectId,
          status: "POSTED",
        },
        account: { type: "EXPENSE" },
      },
      _sum: { amount: true },
    });

    const expenses = expenseMovements.reduce((s, m) => s + Number(m._sum.amount ?? 0), 0);

    // الإيرادات (للاطلاع)
    const revenueMovements = await prisma.journalEntryLine.groupBy({
      by: ["accountId"],
      where: {
        journalEntry: {
          projectId,
          status: "POSTED",
        },
        account: { type: "REVENUE" },
      },
      _sum: { amount: true },
    });

    const revenues = revenueMovements.reduce((s, m) => s + Number(m._sum.amount ?? 0), 0);

    const balance = budget - expenses;

    // 3. مؤشر المطابقة (الفرق بين مجموع الأرصدة البنكية والمصروفات)
    const totalBankBalances = project.bankAccounts.reduce(
      (s, a) => s + Number(a.balance),
      0
    );

    // 4. عدد القيود
    const journalEntriesCount = await prisma.journalEntry.count({
      where: { projectId },
    });

    // 5. عدد بنود الشجرة المرتبطة
    const chartAccountsCount = await prisma.projectBankAccount.count({
  where: { projectId},   // ✅
});

// ✅ جلب كل القيود
  const journalEntries = await prisma.journalEntry.findMany({
    where: { projectId },
    include: {
      createdBy: { select: { id: true, name: true } },
      lines: {
        include: {
          account: { select: { id: true, code: true, name: true } },
        },
      },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  // حساب المبلغ الإجمالي لكل قيد
  const entriesWithTotal = journalEntries.map((entry) => ({
    ...entry,
    totalAmount: entry.lines
      .filter((l) => l.type === "DEBIT")
      .reduce((s, l) => s + Number(l.amount), 0),
  }));

  // ✅ حساب الأرصدة لكل بند شجرة
  const accountChartsWithBalance = project.accountCharts.map((acc) => {
    const debit = Number(acc.debitTotal);
    const credit = Number(acc.creditTotal);
    const balance = acc.nature === "DEBIT" ? debit - credit : credit - debit;
    return { ...acc, balance };
  })

  return {
    project: {
      ...project,
      accountCharts: accountChartsWithBalance,
        documents
    },
    kpi: {
      budget,
      expenses,
      balance,
      revenues,
      totalBankBalances,
      journalEntriesCount: journalEntries.length,
      chartAccountsCount: project.accountCharts.length,
      expensePercentage: budget > 0 ? (expenses / budget) * 100 : 0,
    },
    journalEntries: entriesWithTotal,
      documents
  };


    // return {
    //   project,
    //   kpi: {
    //     budget,
    //     expenses,
    //     balance,
    //     revenues,
    //     totalBankBalances,
    //     journalEntriesCount,
    //     chartAccountsCount,
    //     expensePercentage: budget > 0 ? (expenses / budget) * 100 : 0,
    //   },
    // };
   }
}