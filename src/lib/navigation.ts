import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  FolderKanban,
  Network,
  BookOpen,
  BarChart3,
  Users,
  UserCog,
  FileText,
  Receipt,
  CreditCard,
  Settings,
  Building2,
  Shield,
  ScrollTest,
 PlayCircle,
  Landmark,
  ArrowDown,
  Scale
} from "lucide-react";

export type UserRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "ORG_ADMIN"
  | "FINANCIAL_MANAGER"
  | "ACCOUNTANT"
  | "PROJECT_MANAGER"
  | "AUDITOR"
  | "VIEWER";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  roles?: UserRole[]; // إذا لم تُحدد، يظهر للجميع
  children?: NavItem[];
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

const ADMINS: UserRole[] = ["SUPER_ADMIN", "ADMIN", "ORG_ADMIN"];
export const navigation: NavSection[] = [
  {
    title: "الرئيسية",
    items: [
      {
        href: "/",
        label: "لوحة التحكم",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "المحاسبة",
    items: [
      {
        href: "/projects",
        label: "المشاريع",
        icon: FolderKanban,
        roles: [...ADMINS, "FINANCIAL_MANAGER", "PROJECT_MANAGER", "ACCOUNTANT", "AUDITOR"],
      },
      {
        href: "/accounts",
        label: "شجرة الحسابات",
        icon: Network,
        roles: [...ADMINS, "FINANCIAL_MANAGER", "ACCOUNTANT"],
      },
      {
        href: "/journal-entries",
        label: "القيود اليومية",
        icon: BookOpen,
        roles: [...ADMINS, "FINANCIAL_MANAGER", "ACCOUNTANT"],
      },
    
      {
  href: "/bank-accounts",
  label: "الحسابات البنكية والخزينة",
  icon: Landmark, // استوردها من lucide-react
  roles: [...ADMINS, "FINANCIAL_MANAGER", "ACCOUNTANT"],
},

{
        href: "/bank-reconciliations",
        label: "التسويات البنكية",
        icon: Scale,
        roles: [...ADMINS, "FINANCIAL_MANAGER", "ACCOUNTANT"],
      },
    ],
  },

  
  {
    title:"الأصوال الثابتة",
    items:[
      {
        href:"/fixed-assets",
        label:"قائمه الأصوال",
        icon:Building2,
        roles:[...ADMINS,"FINANCIAL_MANAGER","ACCOUNTANT"]
      },
      {
        href:"/fixed-assets/depreciation",
        label:"تشغيل الاهلاك",
        icon:PlayCircle,
        roles:[...ADMINS,"FINANCIAL_MANAGER","ACCOUNTANT"]

      }
    ]
  },

  {
    title: "التقارير",
    items: [
      {
        href: "/reports",
        label: "القوائم المالية",
        icon: BarChart3,
        roles: [...ADMINS, "FINANCIAL_MANAGER", "AUDITOR", "VIEWER"],
      },
    ],
  },
  {
    title: "الإدارة",
    items: [
      {
        href: "/users",
        label: "المستخدمون والصلاحيات",
        icon: UserCog,
        roles: [...ADMINS],
      },
      {
        href: "/organization",
        label: "بيانات المنظمة",
        icon: Building2,
        roles: [...ADMINS],
      },
      //   {
      //   href: "/banks",
      //   label: "إدارة البنوك",
      //   icon: Landmark,
      //   roles: [...ADMINS, "FINANCIAL_MANAGER"],
      // },
{
  href: "/settings",
  label: "الإعدادات",
  icon: Settings,
  roles: [...ADMINS,"FINANCIAL_MANAGER","ACCOUNTANT"],

},
    ],
  },
      
    ]
