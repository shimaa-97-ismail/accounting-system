import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

// ✅ GET: يرجع بيانات المنظمة (JSON)
export async function GET() {
  try {
    await requireUser();
    const org = await prisma.organization.findFirst();
    return successResponse(org);
  } catch (error) {
    return errorResponse(error);
  }
}

// ✅ POST: ينشئ منظمة جديدة
export async function POST(req: NextRequest) {
  try {
    await requireUser();
    const body = await req.json();

    const existing = await prisma.organization.findFirst();
    if (existing) {
      return errorResponse(new Error("المنظمة موجودة بالفعل — استخدم التعديل"));
    }

    const org = await prisma.organization.create({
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

    return successResponse(org, 201);
  } catch (error) {
    return errorResponse(error);
  }
}