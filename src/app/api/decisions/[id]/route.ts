import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type P = { params: Promise<{ id: string }> };

export async function DELETE(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    await prisma.decision.delete({ where: { id } });
    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}