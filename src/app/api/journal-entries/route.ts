// app/api/journal-entries/route.ts
import { NextRequest } from "next/server";
import { journalEntryService } from "@/services/journal-entry.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const filters = Object.fromEntries(req.nextUrl.searchParams);
    const result = await journalEntryService.list(filters);
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const entry = await journalEntryService.create(body, user.id);
    return successResponse(entry, 201);
  } catch (error) {
    return errorResponse(error);
  }
}