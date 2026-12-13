import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import type { UserRole } from "@/lib/navigation";

type AppLayoutProps = {
  title: string;
  children: React.ReactNode;
  userRole?: UserRole;
  userName?: string;
  userTitle?: string;
};

export function AppLayout({
  title,
  children,
  userRole,
  userName,
  userTitle,
}: AppLayoutProps) {
  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar userRole={userRole} userName={userName} userTitle={userTitle} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header title={title} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}