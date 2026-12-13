import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-guard";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED = ["application/pdf", "image/png", "image/jpeg", "image/webp",
  "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

export async function POST(req: NextRequest) {
  try {
    await requireUser();
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const projectId = formData.get("projectId") as string;

    if (!file) return NextResponse.json({ ok: false, error: "لا يوجد ملف" }, { status: 400 });
    if (file.size > MAX_SIZE) return NextResponse.json({ ok: false, error: "الملف أكبر من 10MB" }, { status: 400 });
    if (!ALLOWED.includes(file.type)) return NextResponse.json({ ok: false, error: "نوع الملف غير مسموح" }, { status: 400 });

    const dir = join(process.cwd(), "public", "uploads", "projects", projectId);
    await mkdir(dir, { recursive: true });

    const ext = file.name.split(".").pop() || "bin";
    const filename = `${randomUUID()}.${ext}`;
    const filepath = join(dir, filename);

    await writeFile(filepath, Buffer.from(await file.arrayBuffer()));

    const url = `/uploads/projects/${projectId}/${filename}`;
    return NextResponse.json({ ok: true, url });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}