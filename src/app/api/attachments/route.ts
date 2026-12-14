import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
  "application/pdf",
  "image/png", "image/jpeg", "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const formData = await req.formData();

    const file = formData.get("file") as File;
    const projectId = formData.get("projectId") as string | null;
    const journalEntryId = formData.get("journalEntryId") as string | null;

    if (!file) {
      return errorResponse(new Error("لا يوجد ملف"));
    }

    if (!projectId && !journalEntryId) {
      return errorResponse(new Error("يجب تحديد المشروع أو القيد"));
    }

    if (file.size > MAX_SIZE) {
      return errorResponse(new Error("الملف أكبر من 10MB"));
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return errorResponse(new Error("نوع الملف غير مسموح"));
    }

    // تحديد المجلد
    const folder = projectId
      ? `projects/${projectId}`
      : `journal-entries/${journalEntryId}`;

    const dir = join(process.cwd(), "public", "uploads", folder);
    await mkdir(dir, { recursive: true });

    const ext = file.name.split(".").pop() || "bin";
    const storedName = `${randomUUID()}.${ext}`;
    const filepath = join(dir, storedName);

    await writeFile(filepath, Buffer.from(await file.arrayBuffer()));
    console.log("[upload] prisma.attachment:", typeof prisma.attachment);
    // حفظ السجل
    const attachment = await prisma.attachment.create({
      data: {
        projectId: projectId || null,
        journalEntryId: journalEntryId || null,
        name: file.name,
        url: `/uploads/${folder}/${storedName}`,
        type: file.type,
        size: file.size,
        uploadedById: user.id,
      },
      include: {
        uploadedBy: { select: { id: true, name: true } },
      },
    });
       if (projectId) {
      revalidatePath(`/projects/${projectId}`);
    }
    if (journalEntryId) {
      revalidatePath(`/journal-entries/${journalEntryId}`);
    }

    return successResponse(attachment, 201);
  } catch (error) {
    console.error("[upload] error:", error);
    return errorResponse(error);
  }
}