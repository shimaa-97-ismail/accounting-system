"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";   
import {
  ChevronDown,
  ChevronLeft,
  PanelRightClose,
  PanelRightOpen,
  LogOut,
    Loader2,
     Menu,
  X,
} from "lucide-react";
import { navigation, type NavItem, type UserRole } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type SidebarProps = {
  userRole?: UserRole;
  userName?: string;
  userTitle?: string;
  orgName?: string;
};

const SIDEBAR_COLLAPSED_KEY = "rekaz-sidebar-collapsed";

export function Sidebar({
    userRole: propRole,
  userName: propName,
  userTitle: propTitle,
  orgName = "رِكاز المحاسبي",
}: SidebarProps) {
  const pathname = usePathname();
  const { data: session, status } = useSession(); 
  const [collapsed, setCollapsed] = useState(false);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

    // ✅ القيم الفعلية: من الجلسة لو موجودة، وإلا من الـ props
  const effectiveUser = (session?.user ?? {}) as {
    name?: string | null;
    role?: string | null;
    jobTitle?: string | null;
  };

    const userName = effectiveUser.name ?? propName ?? "مستخدم";
  const userTitle =
    effectiveUser.jobTitle ??
    propTitle ??
    (effectiveUser.role === "ADMIN"
      ? "مدير النظام"
      : effectiveUser.role === "FINANCIAL_MANAGER"
      ? "مدير مالي"
      : "مستخدم");
  const userRole = (effectiveUser.role as UserRole) ?? propRole ?? "ORG_ADMIN";

 // ✅ تسجيل الخروج
  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut({ callbackUrl: "/login" });
    } catch {
      setIsSigningOut(false);
    }
  };

  // استرجاع الحالة من localStorage
  useEffect(() => {
    const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (saved === "true") setCollapsed(true);
    setMounted(true);
  }, []);

  // حفظ الحالة
  useEffect(() => {
    if (mounted) {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    }
  }, [collapsed, mounted]);

    // ============ غلق الـ mobile sidebar عند تغيير المسار ============
  // useEffect(() => {
  //   setMobileOpen(false);
  // }, [pathname]);

  const toggleCollapsed = () => setCollapsed(!collapsed);

  const toggleMenu = (href: string) => {
    setOpenMenus((prev) => ({ ...prev, [href]: !prev[href] }));
  };

  const canSee = (item: NavItem): boolean => {
    if (!item.roles) return true;
    return item.roles.includes(userRole);
  };

  const isActive = (href: string): boolean => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const initials = userName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")||"?";

    const SidebarContent=({isMobile}:{isMobile:boolean})=>{
      const showText=isMobile||!collapsed;
    }


  return (
    <aside
      className={cn(
        "bg-surface-card border-l border-border flex flex-col h-screen sticky top-0 transition-all duration-300 z-20",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* ===== Header / Logo ===== */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between gap-2">
          {!collapsed && (
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center text-primary-on font-bold flex-shrink-0"
                style={{ backgroundColor: "var(--theme-primary)" }}
              >
                ر
              </div>
              <div className="min-w-0">
                <h1 className="font-bold text-content text-sm truncate">
                  {orgName}
                </h1>
                <p className="text-[10px] text-content-muted truncate">
                   نظام محاسبي متكامل
                </p>
              </div>
            </div>
          )}

          {collapsed && (
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-primary-on font-bold mx-auto"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              ر
            </div>
          )}

          {!collapsed && (
            <button
              onClick={toggleCollapsed}
              className="p-1.5 rounded-lg hover:bg-surface-muted text-content-muted hover:text-content transition flex-shrink-0"
              title="تصغير القائمة"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            onClick={toggleCollapsed}
            className="mt-3 w-full p-1.5 rounded-lg hover:bg-surface-muted text-content-muted hover:text-content transition"
            title="تكبير القائمة"
          >
            <PanelRightOpen className="w-4 h-4 mx-auto" />
          </button>
        )}
      </div>

      {/* ===== Navigation ===== */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
       {status === "loading" ? (
    // ✅ skeleton بدل ما تظهر قوائم ORG_ADMIN الوهمية
    <div className="space-y-2 px-2 py-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="h-10 rounded-lg bg-surface-muted animate-pulse"
        />
      ))}
    </div>
  ) : (
        navigation.map((section) => {
          const visibleItems = section.items.filter(canSee);
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.title} className="mb-5">
              {!collapsed && (
                <h3 className="text-[10px] font-bold text-content-muted uppercase tracking-wider px-3 mb-2">
                  {section.title}
                </h3>
              )}

              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  const hasChildren = item.children && item.children.length > 0;
                  const isOpen = openMenus[item.href];

                  return (
                    <div key={item.href}>
                      <Link
                        href={hasChildren ? "#" : item.href}
                        onClick={(e) => {
                          if (hasChildren) {
                            e.preventDefault();
                            toggleMenu(item.href);
                          }
                        }}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group relative",
                          active
                            ? "text-primary-on shadow-sm"
                            : "text-content-secondary hover:bg-surface-muted hover:text-content",
                          collapsed && "justify-center"
                        )}
                        style={
                          active
                            ? { backgroundColor: "var(--theme-primary)" }
                            : undefined
                        }
                      >
                        {/* Active indicator bar */}
                        {active && !collapsed && (
                          <span
                            className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-l-full"
                            style={{
                              backgroundColor: "var(--theme-secondary)",
                            }}
                          />
                        )}

                        <Icon
                          className={cn(
                            "w-[18px] h-[18px] flex-shrink-0",
                            active ? "text-primary-on" : ""
                          )}
                        />

                        {!collapsed && (
                          <>
                            <span className="flex-1 truncate text-right">
                              {item.label}
                            </span>

                            {item.badge && (
                              <span
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                                style={{
                                  backgroundColor:
                                    "var(--theme-secondary-container)",
                                  color: "var(--theme-secondary)",
                                }}
                              >
                                {item.badge}
                              </span>
                            )}

                            {hasChildren && (
                              <ChevronDown
                                className={cn(
                                  "w-3.5 h-3.5 transition-transform",
                                  isOpen && "rotate-180"
                                )}
                              />
                            )}
                          </>
                        )}
                      </Link>

                      {/* Submenu */}
                      {hasChildren && isOpen && !collapsed && (
                        <div className="mt-1 mr-6 pr-3 border-r-2 border-border space-y-1">
                          {item.children!.filter(canSee).map((child) => {
                            const ChildIcon = child.icon;
                            const childActive = isActive(child.href);
                            return (
                              <Link
                                key={child.href}
                                href={child.href}
                                className={cn(
                                  "flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition",
                                  childActive
                                    ? "bg-surface-muted text-primary"
                                    : "text-content-secondary hover:bg-surface-muted hover:text-content"
                                )}
                              >
                                <ChildIcon className="w-3.5 h-3.5" />
                                <span className="truncate">{child.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
      </nav>

      {/* ===== User Footer ===== */}
  <div className="p-3 border-t border-border">
        {status === "loading" ? (
          // ✅ حالة التحميل
          <div className="flex items-center justify-center p-3">
            <Loader2 className="w-4 h-4 animate-spin text-content-muted" />
          </div>
        ) : !collapsed ? (
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-muted transition group">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-primary-on font-bold text-xs flex-shrink-0"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-content truncate">
                {userName}
              </p>
              <p className="text-[10px] text-content-muted truncate">
                {userTitle}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="p-1.5 rounded-lg hover:bg-danger/10 text-content-muted hover:text-danger transition opacity-0 group-hover:opacity-100 disabled:opacity-50"
              title="تسجيل الخروج"
            >
              {isSigningOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-primary-on font-bold text-xs"
              style={{ backgroundColor: "var(--theme-primary)" }}
              title={userName}
            >
              {initials}
            </div>
            <button
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="p-1.5 rounded-lg hover:bg-danger/10 text-content-muted hover:text-danger transition disabled:opacity-50"
              title="تسجيل الخروج"
            >
              {isSigningOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}