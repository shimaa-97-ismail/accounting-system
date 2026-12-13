import { NextRequest } from "next/server";
import { fixedAssetService } from "@/services/fixed-asset.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const result = await fixedAssetService.runDepreciation(await req.json(), user.id);
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}