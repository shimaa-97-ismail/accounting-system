import { AppLayout } from "@/components/layout/AppLayout";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import ImportAccountsClient from "./ImportAccountsClient";

export default async function ImportAccountsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <AppLayout title="استيراد شجرة الحسابات">
      <div className="max-w-4xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-content">استيراد شجرة الحسابات</h1>
          <p className="text-xs text-content-secondary mt-1">
            ارفع ملف Excel أو CSV يحتوي على شجرة الحسابات
          </p>
        </div>

        <ImportAccountsClient />
      </div>
    </AppLayout>
  );
}