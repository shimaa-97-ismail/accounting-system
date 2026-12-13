// app/api/journal-entries/[id]/post/route.ts
import { NextRequest } from "next/server";
import { journalEntryService } from "@/services/journal-entry.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireUser();
    console.log(user);
    
    const { id } = await params;
    const entry = await journalEntryService.post(id, user.id);
    return successResponse(entry);
  } catch (error) {
    return errorResponse(error);
  }
}