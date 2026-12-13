// types/journal-entry.ts
export type JournalEntryStatus = "PENDING_REVIEW" | "POSTED" | "CANCELLED";
export type JournalEntryLineType = "DEBIT" | "CREDIT";
export type DocumentType = "INVOICE" | "RECEIPT" | "CONTRACT" | "BANK_STATEMENT" | "OTHER";

export interface JournalEntryLineDTO {
  id: string;
  accountId: string;
  account?: { id: string; code: string; name: string };
  type: JournalEntryLineType;
  amount: number;
  description?: string | null;
}

export interface JournalEntryAttachmentDTO {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  uploadedById: string;
  uploadedBy?: { id: string; name: string };
  uploadedAt: string;
}

export interface JournalEntryDTO {
  id: string;
  entryNumber: string;
  date: string;
  documentNumber?: string | null;
  documentType?: DocumentType | null;
  reference?: string | null;
  description?: string | null;
  status: JournalEntryStatus;
  projectId?: string | null;
  project?: { id: string; name: string; code: string } | null;
  createdById: string;
  createdBy?: { id: string; name: string };
  reviewedById?: string | null;
  reviewedBy?: { id: string; name: string } | null;
  reviewedAt?: string | null;
  postedAt?: string | null;
  lines: JournalEntryLineDTO[];
  attachments: JournalEntryAttachmentDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateJournalEntryLineInput {
  accountId: string;
  type: JournalEntryLineType;
  amount: number;
  description?: string;
}

export interface CreateJournalEntryInput {
  date: string;
  documentNumber?: string;
  documentType?: DocumentType;
  reference?: string;
  description?: string;
  projectId?: string;
  lines: CreateJournalEntryLineInput[];
}

export interface JournalEntryFilters {
  status?: JournalEntryStatus;
  projectId?: string;
  fromDate?: string;
  toDate?: string;
  accountId?: string;
  search?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}