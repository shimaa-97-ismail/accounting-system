import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";
import { unlink } from "fs/promises";
import { join } from "path";

type P = { params: Promise<{ id: string }> };

export async function DELETE(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;

    const attachment = await prisma.attachment.findUnique({
      where: { id },
    });

    if (!attachment) {
      return errorResponse(new Error("الملف غير موجود"));
    }

    // حذف الملف الفيزيائي
    try {
      const pathParts = attachment.url.split("/");
      const fileName = pathParts.pop();
      const folder = pathParts.join("/");
      if (fileName) {
        await unlink(join(process.cwd(), "public", folder, fileName));
      }
    } catch {
      // تجاهل
    }

    await prisma.attachment.delete({ where: { id } });

    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}