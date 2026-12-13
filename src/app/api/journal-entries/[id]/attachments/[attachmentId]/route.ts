// app/api/journal-entries/[id]/attachments/[attachmentId]/route.ts
import { NextRequest } from "next/server";
import { attachmentService } from "@/services/attachment.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type RouteParams = { params: Promise<{ id: string; attachmentId: string }> };

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireUser();
    const { attachmentId } = await params;
    await attachmentService.delete(attachmentId, user.id);
    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}