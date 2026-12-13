import { NextRequest } from "next/server";
import { bankAccountService } from "@/services/bank-account.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";
import { serializePrisma } from "@/lib/serialize";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const sp = Object.fromEntries(req.nextUrl.searchParams);
    const list = await bankAccountService.list({
      accountType: sp.accountType,
      status: sp.status,
    });
    return successResponse(serializePrisma(list));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const created = await bankAccountService.create(await req.json(), user.id);
    return successResponse(serializePrisma(created), 201);
  } catch (error) {
    return errorResponse(error);
  }
}

