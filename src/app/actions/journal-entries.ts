"use server";

import { journalEntryService } from "@/services/journal-entry.service";
import { attachmentService } from "@/services/attachment.services";
import { requireUser } from "@/lib/auth-guard";
import { AppError } from "@/lib/error";
import { serializePrisma } from "@/lib/serialize";        
import type { ActionResult } from "@/types/journal-entry";
import { revalidatePath } from "next/cache";

function getPrismaErrorCode(error: unknown): string | null {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof (error as any).code === "string" &&
    (error as any).code.startsWith("P")
  ) {
    return (error as any).code;
  }
  return null;
}
// ============ ترجمة الأخطاء لرسائل مفيدة ============
function toResult<T>(error: unknown): ActionResult<T> {
  if (error instanceof AppError) {
    return {
      ok: false,
      error: error.message,
      fieldErrors: (error as any).fieldErrors,
    };
  }

  const code = getPrismaErrorCode(error);
  if (code) {
    console.error("[Prisma Error]", code, (error as any).meta);

    if (code === "P2021") {
      return { ok: false, error: "خطأ في إعداد قاعدة البيانات — الجدول غير موجود. راجع الـ migration." };
    }
    if (code === "P2022") {
      return { ok: false, error: "خطأ في إعداد قاعدة البيانات — عمود غير موجود. شغّل npx prisma migrate dev." };
    }
   if (code === "P2002") {
      // ✅ استخرج اسم الحقل
      const target = (error as any)?.meta?.target;
      const fieldName = Array.isArray(target) ? target.join(", ") : target;
      
      return {
        ok: false,
        error: `قيمة مكررة في الحقل: ${fieldName || "غير معروف"}`,
      };
    }
    if (code === "P2003") {
      return { ok: false, error: "مرجع غير موجود (foreign key). تحقق من الحساب/المستخدم/المشروع." };
    }
    return { ok: false, error: `خطأ في قاعدة البيانات (${code}). راجع الـ terminal.` };
  }

  console.error("[Unknown Error]", error);
  return {
    ok: false,
    error:
      process.env.NODE_ENV === "development" && error instanceof Error
        ? error.message
        : "خطأ داخلي",
  };
}
// ============ إنشاء قيد ============
export async function createJournalEntryAction(
  input: unknown
): Promise<ActionResult<any>> {
  try {
    const user = await requireUser();
    const data = await journalEntryService.create(input, {
      userId: user.id,
      userRole: (user as any).role,
    });
    revalidatePath("/journal-entries");
    // ✅ serialize قبل الـ return
    return { ok: true, data: serializePrisma(data) };
  } catch (error) {
    return toResult(error);
  }
}

// ============ ترحيل ============
export async function postJournalEntryAction(
  id: string
): Promise<ActionResult<any>> {
  try {
    const user = await requireUser();
    const data = await journalEntryService.post(id,  {
      userId: user.id,
      userRole: (user as any).role,
    });
    revalidatePath("/journal-entries");
    return { ok: true, data: serializePrisma(data) };
  } catch (error) {
    return toResult(error);
  }
}

// ============ إلغاء ============
export async function cancelJournalEntryAction(
  id: string,
  reason?: string
): Promise<ActionResult<any>> {
  try {
    const user = await requireUser();
    const data = await journalEntryService.cancel(id, { reason },{
      userId: user.id,
      userRole: (user as any).role,
    });;
    revalidatePath("/journal-entries");
    return { ok: true, data: serializePrisma(data) };
  } catch (error) {
    return toResult(error);
  }
}

// ============ حذف ============
export async function deleteJournalEntryAction(
  id: string
): Promise<ActionResult<any>> {
  try {
    const user = await requireUser();
    await journalEntryService.delete(id,{userId: user.id,
      userRole: (user as any).role,
    });
    revalidatePath("/journal-entries");
    return { ok: true, data: { deleted: true } };
  } catch (error) {
    return toResult(error);
  }
}

// ============ رفع مرفق ============
export async function uploadAttachmentAction(
  journalEntryId: string,
  file: File
): Promise<ActionResult<any>> {
  try {
    const user = await requireUser();
    const data = await attachmentService.upload(journalEntryId, file, {
      userId: user.id,
      userRole: (user as any).role,
    });
    revalidatePath("/journal-entries");
    return { ok: true, data: serializePrisma(data) };
  } catch (error) {
    return toResult(error);
  }
}

// ============ حذف مرفق ============
export async function deleteAttachmentAction(
  attachmentId: string
): Promise<ActionResult<any>> {
  try {
    const user = await requireUser();
    await attachmentService.delete(attachmentId, { userId: user.id,
      userRole: (user as any).role,
    });
    revalidatePath("/journal-entries");
    return { ok: true, data: { deleted: true } };
  } catch (error) {
    return toResult(error);
  }
}

export async function updateJournalEntryAction(
  id: string,
  input: unknown
): Promise<ActionResult<any>> {
  try {
    const user = await requireUser();
     const data = await journalEntryService.update(id, input, {
      userId: user.id,
      userRole: (user as any).role as string,
    });
    revalidatePath("/journal-entries");
    revalidatePath(`/journal-entries/${id}`);
    return { ok: true, data: serializePrisma(data) };
  } catch (error) {
    return toResult(error);
  }
}