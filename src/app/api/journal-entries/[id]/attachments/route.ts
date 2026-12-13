// app/api/journal-entries/[id]/attachments/route.ts
import { NextRequest } from "next/server";
import { attachmentService } from "@/services/attachment.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return successResponse({ ok: false, error: "لم يتم إرسال ملف" }, 400);
    }
    const attachment = await attachmentService.upload(id, file, user.id);
    return successResponse(attachment, 201);
  } catch (error) {
    return errorResponse(error);
  }
}