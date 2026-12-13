"use client";

import React, { useState, useEffect } from "react";
import {
  Folder,
  FolderOpen,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronLeft,
  Search,
  Layers,
  CheckCircle2,
  X,
  Loader2,
  AlertCircle,
  Upload,
} from "lucide-react";
import Link from "next/link"
import { AppLayout } from "@/components/layout/AppLayout";
import { cn } from "@/lib/utils";
import { computeBalance } from "@/lib/account-balance";
// ============ الأنواع ============

interface AccountNode {
  id: string;
  code: string;
  name: string;
  level: number;
  type: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
  nature: "DEBIT" | "CREDIT";
  openingBalance: number;
  debitTotal: number | string;
  creditTotal: number | string;
  isLeaf: boolean;
  parentId: string | null;
  children?: AccountNode[];
}

// ترجمة النوع للعرض
const TYPE_LABELS: Record<string, string> = {
  ASSET: "الأصول",
  LIABILITY: "الخصوم والالتزامات",
  EQUITY: "حقوق الملكية",
  REVENUE: "الإيرادات",
  EXPENSE: "المصروفات",
};

export default function ChartOfAccountsPage() {
  const [treeData, setTreeData] = useState<AccountNode[]>([]); // 👈 تبدأ فارغة
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>(
    {},
  );

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [targetParentId, setTargetParentId] = useState<string | null>(null);
  const [editingNode, setEditingNode] = useState<AccountNode | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  // Form
  const [formAccountType, setFormAccountType] = useState<"main" | "sub">(
    "main",
  );
  const [formParentCode, setFormParentCode] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<
    "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE"
  >("ASSET");
  const [formNature, setFormNature] = useState<"DEBIT" | "CREDIT">("DEBIT");
  const [formBalance, setFormBalance] = useState<string>("0.00");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // ============ جلب البيانات ============
  const fetchAccounts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/accounts");
      if (res.ok) {
        const flatAccounts = await res.json();

        // تحويل المصفوفة المسطحة إلى شجرة
        const map = new Map();
        const roots: AccountNode[] = [];

        flatAccounts.forEach((acc: any) =>
          map.set(acc.id, { ...acc, children: [] }),
        );

        flatAccounts.forEach((acc: any) => {
          const node = map.get(acc.id);
          if (acc.parentId && map.has(acc.parentId)) {
            map.get(acc.parentId).children.push(node);
          } else {
            roots.push(node);
          }
        });

        setTreeData(roots);
      }
    } catch (error) {
      console.error("Failed to fetch accounts", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  // ============ الحسابات ============

  // const computeTotal = (node: AccountNode): number => {
  //   if (node.isLeaf) return Number(node.openingBalance) || 0;
  //   if (!node.children || node.children.length === 0) return 0;
  //   return node.children.reduce((acc, child) => acc + computeTotal(child), 0);
  // };
  const computeTotal = (node: AccountNode): number => {
    if (node.isLeaf) {
      // ✅ computeBalance = openingBalance ± (debitTotal - creditTotal) حسب الطبيعة
      return computeBalance(node);
    }
    if (!node.children || node.children.length === 0) return 0;
    return node.children.reduce((acc, child) => acc + computeTotal(child), 0);
  };

  const formatNumber = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const toggleNode = (id: string) => {
    setExpandedNodes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const allIds: Record<string, boolean> = {};
    const traverse = (nodes: AccountNode[]) => {
      nodes.forEach((n) => {
        allIds[n.id] = true;
        if (n.children) traverse(n.children);
      });
    };
    traverse(treeData);
    setExpandedNodes(allIds);
  };

  const collapseAll = () => setExpandedNodes({});

  const handleOpenAddModal = (parentId: string | null = null) => {
    setModalMode("add");
    setTargetParentId(parentId);
    setFormError("");

    if (parentId) {
      setFormAccountType("sub");
      const parent = findNodeById(treeData, parentId);
      if (parent) {
        setFormParentCode(parent.code);
        setFormType(parent.type); // نفس نوع الأب
        setFormNature(parent.nature);
      }
    } else {
      setFormAccountType("main");
      setFormType("ASSET");
      setFormNature("DEBIT");
    }
    setFormCode("");
    setFormName("");
    setFormBalance("0.00");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (node: AccountNode) => {
    setModalMode("edit");
    setEditingNode(node);
    setFormName(node.name);
    setFormCode(node.code);
    setFormType(node.type);
    setFormNature(node.nature);
    setFormBalance(
      node.openingBalance ? node.openingBalance.toString() : "0.00",
    );
    setFormError("");
    setIsModalOpen(true);
  };

  const findNodeById = (
    nodes: AccountNode[],
    id: string,
  ): AccountNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findNodeById(node.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  const handleDeleteNode = async (id: string, name: string) => {
    if (!window.confirm(`هل أنت متأكد من رغبتك في حذف الحساب: "${name}"؟`))
      return;

    try {
      const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      await fetchAccounts(); // تحديث القائمة
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setIsSaving(true);

    if (!formName.trim() || !formCode.trim()) {
      setFormError("اسم وكود الحساب مطلوبان");
      setIsSaving(false);
      return;
    }

    try {
      const payload = {
        code: formCode,
        name: formName,
        type: formType,
        nature: formNature,
        parentId: formAccountType === "main" ? null : targetParentId,
        openingBalance: parseFloat(formBalance) || 0,
      };

      const url =
        modalMode === "edit"
          ? `/api/accounts/${editingNode?.id}`
          : "/api/accounts";
      const method = modalMode === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }

      setIsModalOpen(false);
      await fetchAccounts(); // تحديث الشجرة
    } catch (error: any) {
      setFormError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const filterTree = (nodes: AccountNode[]): AccountNode[] => {
    if (!searchTerm) return nodes;
    const q = searchTerm.toLowerCase();

    return nodes
      .map((node) => {
        const matches =
          node.name.toLowerCase().includes(q) || node.code.includes(q);
        const filteredChildren = node.children ? filterTree(node.children) : [];

        if (matches || filteredChildren.length > 0) {
          return { ...node, children: filteredChildren };
        }
        return null;
      })
      .filter(Boolean) as AccountNode[];
  };

  const displayedTree = filterTree(treeData);

  // ============ عرض الشجرة ============

  const renderTree = (nodes: AccountNode[]) => {
    return nodes.map((node) => {
      const totalBalance = computeTotal(node);
      const isExpanded = !!expandedNodes[node.id];
      const hasChildren = !!node.children && node.children.length > 0;
      const isRoot = node.level === 1;

      return (
        <React.Fragment key={node.id}>
          <div
            className={cn(
              "flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:px-4 border-b border-border transition hover:bg-surface-muted/80 gap-3",
              isRoot && "bg-surface-muted/50 font-bold",
            )}
          >
            {/* الكود والاسم */}
            <div
              className="flex items-center gap-2 flex-1 min-w-0"
              style={{
                paddingRight:
                  window.innerWidth < 640
                    ? `${(node.level - 1) * 12}px`
                    : `${node.level * 20}px`,
              }}
            >
              {hasChildren ? (
                <button
                  onClick={() => toggleNode(node.id)}
                  className="p-1 rounded hover:bg-surface-card text-content-secondary transition shrink-0"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronLeft className="w-4 h-4" />
                  )}
                </button>
              ) : (
                <span className="w-6 inline-block shrink-0" />
              )}

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 truncate">
                {hasChildren ? (
                  isExpanded ? (
                    <FolderOpen
                      className="w-4 h-4 shrink-0"
                      style={{ color: "var(--theme-primary)" }}
                    />
                  ) : (
                    <Folder
                      className="w-4 h-4 shrink-0"
                      style={{ color: "var(--theme-primary)" }}
                    />
                  )
                ) : (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: "var(--theme-primary)" }}
                  />
                )}

                <span className="font-mono text-[10px] sm:text-xs font-bold text-content bg-surface-muted px-2 py-0.5 rounded border border-border shrink-0">
                  {node.code}
                </span>

                <span
                  className={cn(
                    "text-xs sm:text-sm truncate",
                    isRoot
                      ? "text-content font-bold"
                      : "text-content-secondary",
                  )}
                >
                  {node.name}
                </span>

                <span
                  className={cn(
                    "text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full font-medium border shrink-0",
                    node.isLeaf
                      ? ""
                      : "bg-surface-muted text-content-secondary border-border",
                  )}
                  style={
                    node.isLeaf
                      ? {
                          backgroundColor: "var(--theme-primary-container)",
                          color: "var(--theme-primary)",
                          borderColor: "var(--theme-border)",
                        }
                      : {}
                  }
                >
                  {node.isLeaf ? "يقبل القيد" : "رئيسي"}
                </span>
              </div>
            </div>

            {/* الرصيد والإجراءات */}
            <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 pr-8 sm:pr-0">
              <div className="text-left font-mono font-bold text-xs text-content whitespace-nowrap">
                {formatNumber(totalBalance)}{" "}
                <span className="text-[10px] font-sans text-content-muted font-normal">
                  ج.م
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleOpenAddModal(node.id)}
                  title="إضافة بند فرعي"
                  className="p-1.5 text-content-secondary rounded-lg transition hover:bg-primary-container"
                  style={{ color: "var(--theme-primary)" }}
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleOpenEditModal(node)}
                  title="تعديل"
                  className="p-1.5 text-content-secondary hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                >
                  <Edit2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
                <button
                  disabled={hasChildren}
                  onClick={() => handleDeleteNode(node.id, node.name)}
                  title={
                    hasChildren ? "لا يمكن حذف حساب يحتوي على فروع" : "حذف"
                  }
                  className={cn(
                    "p-1.5 rounded-lg transition",
                    hasChildren
                      ? "text-content-muted cursor-not-allowed opacity-40"
                      : "text-content-muted hover:text-danger hover:bg-red-50",
                  )}
                >
                  <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {hasChildren && isExpanded && renderTree(node.children!)}
        </React.Fragment>
      );
    });
  };

  return (
    <AppLayout title="شجرة الحسابات المركزية">
      <div className="space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-content">
                شجرة الحسابات المركزية
              </h1>
              {/* <span
                className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold"
                style={{ backgroundColor: "var(--theme-primary-container)", color: "var(--theme-primary)" }}
              >
                الدليل الموحد 2024
              </span> */}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-3">
              <button
                onClick={() => handleOpenAddModal(null)}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-primary-on text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-xl shadow-sm transition hover:opacity-90 hover:cursor-pointer"
                style={{ backgroundColor: "var(--theme-primary)" }}
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>إضافة بند</span>
              </button>
              <Link
                href="/accounts/import"
                className="flex items-center gap-2 px-4 py-2.5 bg-surface-card hover:bg-surface-muted border border-border text-primary text-xs font-bold rounded-xl"
              >
                <Upload className="w-4 h-4" />
                <span>استيراد</span>
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={expandAll}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-surface-card hover:bg-surface-muted border border-border text-content text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl shadow-sm transition"
            >
              توسيع الكل
            </button>
            <button
              onClick={collapseAll}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-surface-card hover:bg-surface-muted border border-border text-content text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl shadow-sm transition"
            >
              طي الكل
            </button>
          </div>
        </div>

        {/* بطاقات الإجماليات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="bg-surface-card p-3 sm:p-5 rounded-xl sm:rounded-2xl border border-border shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] sm:text-xs font-semibold text-content-secondary">
                إجمالي الأصول المقيدة
              </span>
              <div className="text-lg sm:text-2xl font-black text-content mt-1 number">
                {formatNumber(treeData[0] ? computeTotal(treeData[0]) : 0)}{" "}
                <span className="text-[10px] sm:text-xs text-content-muted font-normal">
                  ج.م
                </span>
              </div>
            </div>
            <div
              className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center font-bold text-sm sm:text-base"
              style={{
                backgroundColor: "var(--theme-primary-container)",
                color: "var(--theme-primary)",
              }}
            >
              1
            </div>
          </div>

          <div className="bg-surface-card p-3 sm:p-5 rounded-xl sm:rounded-2xl border border-border shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] sm:text-xs font-semibold text-content-secondary">
                إجمالي الالتزامات والخصوم
              </span>
              <div className="text-lg sm:text-2xl font-black text-content mt-1 number">
                {formatNumber(treeData[1] ? computeTotal(treeData[1]) : 0)}{" "}
                <span className="text-[10px] sm:text-xs text-content-muted font-normal">
                  ج.م
                </span>
              </div>
            </div>
            <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold text-sm sm:text-base">
              2
            </div>
          </div>
        </div>

        {/* البحث */}
        <div className="bg-surface-card p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border border-border shadow-sm flex items-center gap-2">
          <Search className="w-4 h-4 text-content-muted mr-1 sm:mr-2 shrink-0" />
          <input
            type="text"
            placeholder="بحث برقم الحساب أو الاسم..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs sm:text-sm text-content placeholder:text-content-muted focus:outline-none bg-transparent"
          />
        </div>

        {/* الشجرة */}
        <div className="bg-surface-card rounded-xl sm:rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="p-3 sm:p-4 bg-surface-muted border-b border-border flex items-center justify-between text-[10px] sm:text-xs font-semibold text-content-secondary">
            <span>الهيكل الهرمي</span>
            <div className="flex items-center gap-6 sm:gap-12">
              <span>الرصيد</span>
              <span className="ml-4 sm:ml-6">إجراءات</span>
            </div>
          </div>

          <div className="divide-y divide-border">
            {isLoading ? (
              <div className="p-12 text-center text-content-muted">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                <span className="text-sm">جاري تحميل الشجرة...</span>
              </div>
            ) : displayedTree.length > 0 ? (
              renderTree(displayedTree)
            ) : (
              <div className="p-8 sm:p-12 text-center text-content-muted text-xs sm:text-sm">
                لا توجد نتائج مطابقة أو لم يتم إضافة حسابات بعد
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal (Responsive) */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="w-full h-[90vh] sm:h-auto sm:max-w-xl bg-surface-card rounded-t-2xl sm:rounded-2xl shadow-2xl border border-border overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-surface-muted shrink-0">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl text-primary-on flex items-center justify-center font-bold shrink-0"
                  style={{ backgroundColor: "var(--theme-primary)" }}
                >
                  <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-content">
                    {modalMode === "add"
                      ? "إضافة بند جديد"
                      : "تعديل بيانات البند"}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-content-muted hidden sm:block">
                    تحديد المستوى الهرمي والترقيم وفق المعيار الموحد
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-content-muted hover:text-content rounded-lg hover:bg-surface-card transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSaveForm}
              className="p-4 sm:p-6 space-y-4 text-xs sm:text-sm overflow-y-auto flex-1"
            >
              {modalMode === "add" && (
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 bg-surface-muted rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFormAccountType("sub")}
                    className={cn(
                      "py-2 rounded-lg font-bold transition text-[11px] sm:text-xs",
                      formAccountType === "sub"
                        ? "bg-surface-card shadow text-primary"
                        : "text-content-secondary",
                    )}
                  >
                    بند فرعي (تابع)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormAccountType("main")}
                    className={cn(
                      "py-2 rounded-lg font-bold transition text-[11px] sm:text-xs",
                      formAccountType === "main"
                        ? "bg-surface-card shadow text-primary"
                        : "text-content-secondary",
                    )}
                  >
                    بند رئيسي (جذر)
                  </button>
                </div>
              )}

              {formAccountType === "sub" && modalMode === "add" && (
                <div className="space-y-1">
                  <label className="font-semibold text-content-secondary block text-[11px] sm:text-xs">
                    الحساب الأب *
                  </label>
                  <input
                    type="text"
                    value={formParentCode}
                    onChange={(e) => setFormParentCode(e.target.value)}
                    placeholder="مثال: 1101"
                    className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content focus:outline-none focus:border-primary text-xs"
                    readOnly // نجعله للقراءة فقط لأننا نعرف الأب من الضغط
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-content-secondary block text-[11px] sm:text-xs">
                    كود الحساب *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    disabled={modalMode === "edit"}
                    className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-content focus:outline-none focus:border-primary disabled:opacity-60 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-content-secondary block text-[11px] sm:text-xs">
                    النوع *
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    disabled={modalMode === "edit"}
                    className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content font-medium focus:outline-none focus:border-primary text-xs disabled:opacity-60"
                  >
                    <option value="ASSET">أصول</option>
                    <option value="LIABILITY">التزامات</option>
                    <option value="EQUITY">حقوق ملكية</option>
                    <option value="REVENUE">إيرادات</option>
                    <option value="EXPENSE">مصروفات</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-content-secondary block text-[11px] sm:text-xs">
                  اسم الحساب بالعربية *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: حساب البنك الأهلي"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content focus:outline-none focus:border-primary text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-content-secondary block text-[11px] sm:text-xs">
                    طبيعة الرصيد *
                  </label>
                  <select
                    value={formNature}
                    onChange={(e) =>
                      setFormNature(e.target.value as "DEBIT" | "CREDIT")
                    }
                    className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl text-content font-medium focus:outline-none focus:border-primary text-xs"
                  >
                    <option value="DEBIT">مدين (Debit)</option>
                    <option value="CREDIT">دائن (Credit)</option>
                  </select>
                </div>

                {(!editingNode || editingNode.isLeaf) && (
                  <div className="space-y-1">
                    <label className="font-semibold text-content-secondary block text-[11px] sm:text-xs">
                      الرصيد الافتتاحي (ج.م)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formBalance}
                      onChange={(e) => setFormBalance(e.target.value)}
                      className="w-full px-3 py-2 bg-surface-muted border border-border rounded-xl font-mono text-content focus:outline-none focus:border-primary text-xs"
                    />
                  </div>
                )}
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-[11px] sm:text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {formError}
                </div>
              )}

              {/* Actions (Sticky at bottom for mobile) */}
              <div className="pt-4 border-t border-border flex items-center justify-end gap-2.5 pb-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-border text-content-secondary hover:bg-surface-muted transition text-xs font-semibold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-primary-on font-bold transition shadow-sm hover:opacity-90 text-xs disabled:opacity-50"
                  style={{ backgroundColor: "var(--theme-primary)" }}
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>
                    {isSaving
                      ? "جاري الحفظ..."
                      : modalMode === "add"
                        ? "حفظ البند"
                        : "حفظ التعديلات"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
