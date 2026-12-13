// lib/api-response.ts
import { NextResponse } from "next/server";
import { AppError } from "./error";
import { ZodError } from "zod";

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { ok: false, error: error.message, code: error.code, fieldErrors: (error as any).fieldErrors },
      { status: error.statusCode }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      { ok: false, error: "بيانات غير صالحة", fieldErrors: error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  console.error("[API_ERROR]", error);
  return NextResponse.json({ ok: false, error: "خطأ داخلي" }, { status: 500 });
}