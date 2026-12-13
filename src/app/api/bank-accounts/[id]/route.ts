import { NextRequest } from "next/server";
import { bankAccountService } from "@/services/bank-account.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";
import { serializePrisma } from "@/lib/serialize";

type P = { params: Promise<{ id: string }> };

export async function GET(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    const account = await bankAccountService.getById(id);
    return successResponse(serializePrisma(account));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    const updated = await bankAccountService.update(id, await req.json());
    return successResponse(serializePrisma(updated));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    await bankAccountService.delete(id);
    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}