// repositories/journal-entry.repository.ts
import { prisma } from "@/lib/prisma";
import { Prisma, JournalEntryStatus } from "@prisma/client";
import type { JournalEntryFilters } from "../lib/validations/journal-entry";

const includeRelations = {
  project: { select: { id: true, name: true, code: true } },
  createdBy: { select: { id: true, name: true } },
  reviewedBy: { select: { id: true, name: true } },
  lines: {
    include: {
      account: { select: { id: true, code: true, name: true } },
    },
  },
  attachments: {
    include: {
      uploadedBy: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.JournalEntryInclude;

export const journalEntryRepository = {
  async findById(id: string) {
    return prisma.journalEntry.findUnique({
      where: { id },
      include: includeRelations,
    });
  },

  async findMany(filters: JournalEntryFilters) {
    const where: Prisma.JournalEntryWhereInput = {};

    if (filters.status) where.status = filters.status;
    if (filters.projectId) where.projectId = filters.projectId;
    if (filters.fromDate || filters.toDate) {
      where.date = {};
      if (filters.fromDate) where.date.gte = new Date(filters.fromDate);
      if (filters.toDate) where.date.lte = new Date(filters.toDate);
    }
    if (filters.accountId) {
      where.lines = { some: { accountId: filters.accountId } };
    }
    if (filters.search) {
      where.OR = [
        { entryNumber: { contains: filters.search, mode: "insensitive" } },
        { reference: { contains: filters.search, mode: "insensitive" } },
        { description: { contains: filters.search, mode: "insensitive" } },
        { documentNumber: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    const page = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 20;

    const [data, total] = await Promise.all([
      prisma.journalEntry.findMany({
        where,
        include: includeRelations,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.journalEntry.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  },

  async create(
    data: {
      entryNumber: string;
      date: Date;
      documentNumber?: string;
      documentType?: any;
      reference?: string;
      description?: string;
      projectId?: string;
      createdById: string;
      lines: Array<{
        accountId: string;
        type: "DEBIT" | "CREDIT";
        amount: number;
        description?: string;
      }>;
    }
  ) {
    return prisma.journalEntry.create({
      data: {
        entryNumber: data.entryNumber,
        date: data.date,
        documentNumber: data.documentNumber,
        documentType: data.documentType,
        reference: data.reference,
        description: data.description,
        projectId: data.projectId,
        createdById: data.createdById,
        status: "PENDING_REVIEW",
        lines: {
          create: data.lines.map((l) => ({
            accountId: l.accountId,
            type: l.type,
            amount: l.amount,
            description: l.description,
          })),
        },
      },
      include: includeRelations,
    });
  },

  async updateStatus(
    id: string,
    status: JournalEntryStatus,
    extra: {
      reviewedById?: string;
      reviewedAt?: Date;
      postedAt?: Date;
    } = {}
  ) {
    return prisma.journalEntry.update({
      where: { id },
      data: { status, ...extra },
      include: includeRelations,
    });
  },

  async delete(id: string) {
    return prisma.journalEntry.delete({ where: { id } });
  },

 async generateEntryNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `JE/${year}/`;

  // ✅ جيب أعلى رقم موجود (مش count)
  const lastEntry = await prisma.journalEntry.findFirst({
    where: { entryNumber: { startsWith: prefix } },
    orderBy: { entryNumber: "desc" },
    select: { entryNumber: true },
  });

  let nextNumber = 1;
  if (lastEntry) {
    const lastNumberStr = lastEntry.entryNumber.replace(prefix, "");
    const lastNumber = parseInt(lastNumberStr, 10);
    if (!isNaN(lastNumber)) nextNumber = lastNumber + 1;
  }

  return `${prefix}${String(nextNumber).padStart(4, "0")}`;
},
 async addAttachment(data: {
  journalEntryId: string;
  name: string;
  url: string;
  type: string;
  size: number;
  uploadedById: string;
}) {
    return prisma.attachment.create({ data: {
      journalEntryId: data.journalEntryId,
      name: data.name,
      url: data.url,
      type: data.type,
      size: data.size,
      uploadedById: data.uploadedById,
    },
    include: {
      uploadedBy: { select: { id: true, name: true } },
    },
  });
},

  async deleteAttachment(id: string) {
    return prisma.attachment.delete({ where: { id } });
  },

  async findAttachmentById(id: string) {
    return prisma.attachment.findUnique({
      where: { id },
      include: { journalEntry: true },
    });
  },
  async update(
  id: string,
  data: {
    date?: Date;
    documentNumber?: string;
    documentType?: any;
    reference?: string;
    description?: string;
    projectId?: string | null;
    lines?: Array<{
      accountId: string;
      type: "DEBIT" | "CREDIT";
      amount: number;
      description?: string;
    }>;
  }
) {
  const { lines, ...rest } = data;

  return prisma.$transaction(async (tx) => {
    // لو فيه سطور جديدة → امسح القديمة واستبدلها
    if (lines) {
      await tx.journalEntryLine.deleteMany({
        where: { journalEntryId: id },
      });
    }

    return tx.journalEntry.update({
      where: { id },
      data: {
        ...rest,
        ...(lines && {
          lines: {
            create: lines.map((l) => ({
              accountId: l.accountId,
              type: l.type,
              amount: l.amount,
              description: l.description,
            })),
          },
        }),
      },
      include: includeRelations,
    });
  });
}
};

