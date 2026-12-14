import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-guard";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export async function POST(req: NextRequest) {
  try {
    await requireUser();

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const projectId = (formData.get("projectId") as string) || "temp";

    if (!file) {
      return NextResponse.json({ ok: false, error: "لا يوجد ملف" }, { status: 400 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ ok: false, error: "الملف أكبر من 10MB" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ ok: false, error: "نوع الملف غير مسموح" }, { status: 400 });
    }

    // مجلد الحفظ
    const dir = join(process.cwd(), "public", "uploads", "projects", projectId);
    await mkdir(dir, { recursive: true });

    const ext = file.name.split(".").pop() || "bin";
    const filename = `${randomUUID()}.${ext}`;
    const filepath = join(dir, filename);

    await writeFile(filepath, Buffer.from(await file.arrayBuffer()));

    const url = `/uploads/projects/${projectId}/${filename}`;

    return NextResponse.json({
      ok: true,
      url,
      name: file.name,
      size: file.size,
      mimeType: file.type,
    });
  } catch (e: any) {
    console.error("[project upload]", e);
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireUser();
    const { url } = await req.json();

    if (!url || !url.startsWith("/uploads/projects/")) {
      return NextResponse.json({ ok: false, error: "مسار غير صالح" }, { status: 400 });
    }

    const { unlink } = await import("fs/promises");
    const filepath = join(process.cwd(), "public", url.replace(/^\//, ""));

    try {
      await unlink(filepath);
    } catch {
      // الملف مش موجود — مش مشكلة
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}