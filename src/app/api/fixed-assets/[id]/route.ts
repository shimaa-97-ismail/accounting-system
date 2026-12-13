import { NextRequest } from "next/server";
import { fixedAssetService } from "@/services/fixed-asset.service";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type P = { params: Promise<{ id: string }> };

export async function GET(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    return successResponse(await fixedAssetService.getById(id));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(req: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    return successResponse(await fixedAssetService.update(id, await req.json()));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    await fixedAssetService.delete(id);
    return successResponse({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}