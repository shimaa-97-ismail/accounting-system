// src/app/settings/banks/page.tsx
import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import BanksClient from "./BanksClient";

export default async function BanksPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const banks = await prisma.bank.findMany({
    orderBy: { name: "asc" },
  });

  return (
    <AppLayout title="إدارة البنوك">
      <div className="max-w-4xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-content">إدارة البنوك</h1>
          <p className="text-xs text-content-secondary mt-1">
            البنوك المتاحة للاختيار عند ربط الحسابات البنكية
          </p>
        </div>

        <BanksClient banks={banks} />
      </div>
    </AppLayout>
  );
}