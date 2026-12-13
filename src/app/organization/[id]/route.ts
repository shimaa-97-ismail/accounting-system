import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

type P = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: P) {
  try {
    await requireUser();
    const { id } = await params;
    const body = await req.json();

    const org = await prisma.organization.update({
      where: { id },
      data: {
        name: body.name,
        shortName: body.shortName || null,
        description: body.description || null,
        mission: body.mission || null,
        vision: body.vision || null,
        address: body.address || null,
        city: body.city || null,
        governorate: body.governorate || null,
        taxNumber: body.taxNumber || null,
        registrationNumber: body.registrationNumber || null,
        foundedYear: body.foundedYear || null,
        phone: body.phone || null,
        email: body.email || null,
        website: body.website || null,
      },
    });

    return successResponse(org);
  } catch (error) {
    return errorResponse(error);
  }
}