// app/api/journal-entries/[id]/cancel/route.ts
import { NextRequest } from "next/server";
import { journalEntryService } from "@/services/journal-entry.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const entry = await journalEntryService.cancel(id, body, user.id);
    return successResponse(entry);
  } catch (error) {
    return errorResponse(error);
  }
}