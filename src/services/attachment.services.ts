// services/attachment.service.ts
import { writeFile, mkdir, unlink } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { journalEntryRepository } from "@/repositories/journal-entry.repository";
import { ValidationError, NotFoundError, ForbiddenError } from "@/lib/error";

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
const UPLOAD_DIR = join(process.cwd(), "public", "uploads", "journal");

export const attachmentService = {
  async upload(journalEntryId: string, file: File, userId: string) {
    if (!file) throw new ValidationError("لم يتم إرسال ملف");
    if (file.size > MAX_SIZE) throw new ValidationError("حجم الملف أكبر من 10MB");
    if (!ALLOWED_TYPES.includes(file.type)) throw new ValidationError("نوع الملف غير مسموح");

    const entry = await journalEntryRepository.findById(journalEntryId);
    if (!entry) throw new NotFoundError("القيد غير موجود");
    if (entry.status !== "PENDING_REVIEW") {
      throw new ForbiddenError("لا يمكن رفع ملفات لقيد مرحّل أو ملغى");
    }

    await mkdir(UPLOAD_DIR, { recursive: true });

    const ext = file.name.split(".").pop() || "bin";
    const storedName = `${randomUUID()}.${ext}`;
    const filePath = join(UPLOAD_DIR, storedName);

    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    return journalEntryRepository.addAttachment({
      journalEntryId,
      fileName: file.name,
      fileUrl: `/uploads/journal/${storedName}`,
      fileSize: file.size,
      mimeType: file.type,
      uploadedById: userId,
    });
  },

  async delete(attachmentId: string, userId: string) {
    const attachment = await journalEntryRepository.findAttachmentById(attachmentId);
    if (!attachment) throw new NotFoundError("الملف غير موجود");
    if (attachment.journalEntry.status !== "PENDING_REVIEW") {
      throw new ForbiddenError("لا يمكن حذف ملفات من قيد مرحّل");
    }

    // حاول تحذف الملف من الـ filesystem (بدون ما تفشل لو مش موجود)
    try {
      const fileName = attachment.fileUrl.split("/").pop();
      if (fileName) {
        await unlink(join(UPLOAD_DIR, fileName));
      }
    } catch {
      // ignore
    }

    return journalEntryRepository.deleteAttachment(attachmentId);
  },
};