// app/api/journal-entries/[id]/route.ts
import { NextRequest } from "next/server";
import { journalEntryService } from "@/services/journal-entry.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await requireUser();
    const { id } = await params;
    const entry = await journalEntryService.getById(id);
    return successResponse(entry);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json();
    const entry = await journalEntryService.update(id, body,{userId: user.id,
      userRole: (user as any).role as string,
    });
    return successResponse(entry);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await journalEntryService.delete(id, user.id);
    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}