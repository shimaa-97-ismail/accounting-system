import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guard";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();

    const decision = await prisma.decision.create({
      data: {
        organizationId: body.organizationId,
        decisionNumber: body.decisionNumber,
        title: body.title,
        description: body.description || null,
        decisionDate: new Date(body.decisionDate),
        category: body.category || null,
        createdById: user.id,
      },
    });

    return successResponse(decision, 201);
  } catch (error) {
    return errorResponse(error);
  }
}