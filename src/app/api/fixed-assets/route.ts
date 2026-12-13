import { NextRequest } from "next/server";
import { fixedAssetService } from "@/services/fixed-asset.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const sp = Object.fromEntries(req.nextUrl.searchParams);
    const list = await fixedAssetService.list({
      status: sp.status as string | undefined,
      category: sp.category as string | undefined,
    });
    return successResponse(list);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const created = await fixedAssetService.create(await req.json(), user.id);
    return successResponse(created, 201);
  } catch (error) {
    return errorResponse(error);
  }
}