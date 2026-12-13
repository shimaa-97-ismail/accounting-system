"use client";

import { useState, useEffect } from "react";
import {
  UserPlus, FileSpreadsheet, Search, Key, Edit2, Trash2,
  ShieldCheck, CheckCircle2, ChevronRight, ChevronLeft,
  Mail, Phone, Briefcase, ExternalLink, Loader2
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { AddUserModal, type UserData } from "@/components/users/AddUserModal";

export default function UsersManagementPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  
  // حالة الـ Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserData | null>(null);

  // 1. دالة جلب المستخدمين من الـ API
  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (error) {
      console.error("Failed to fetch users", error);
    } finally {
      setIsLoading(false);
    }
  };

  // جلب المستخدمين عند تحميل الصفحة
  useEffect(() => {
    fetchUsers();
  }, []);

  // 2. دالة الحفظ (إضافة أو تعديل)
  const handleSaveUser = async (data: UserData) => {
    try{
    const url = editingUser ? `/api/users/${editingUser.id}` : "/api/users";
    const method = editingUser ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "حدث خطأ أثناء الحفظ");
    }

    // إذا نجح، أغلق النافذة وأعد جلب البيانات
    setIsModalOpen(false);
    setEditingUser(null);
    await fetchUsers();
  }catch (error: any) {
      alert(`فشل الحفظ: ${error.message}`);
      throw error; // لكي يظهر الخطأ داخل الـ Modal أيضاً
    }
  };

  // 3. دالة الحذف
  const handleDeleteUser = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا المستخدم نهائياً؟")) return;
    
   try {
      const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "حدث خطأ أثناء الحذف");
      }
      await fetchUsers();
    } catch (error: any) {
      alert(`فشل الحذف: ${error.message}`);
    }
  };

  // 4. دالة فتح نافذة التعديل
  const openEditModal = (user: any) => {
    setEditingUser({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      jobTitle: user.jobTitle,
      phone: user.phone,
      isActive: user.isActive
    });
    setIsModalOpen(true);
  };

  // الفلترة والبحث
  const filteredUsers = users.filter((u) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.jobTitle?.toLowerCase().includes(q)
    );
  });

  // دوال مساعدة للعرض
  const getInitials = (name: string) => name.split(" ").slice(0, 2).map(w => w[0]).join("");
  
  const getRoleBadge = (role: string) => {
    switch (role) {
      case "ADMIN": return { label: "مدير نظام", color: "bg-amber-50 text-amber-900 border-amber-300" };
      case "FINANCIAL_MANAGER": return { label: "مدير مالي", color: "bg-emerald-50 text-emerald-800 border-emerald-300" };
      case "ACCOUNTANT": return { label: "محاسب", color: "bg-blue-50 text-blue-800 border-blue-200" };
      case "AUDITOR": return { label: "مراجع", color: "bg-orange-50 text-orange-800 border-orange-200" };
      case "PROJECT_MANAGER": return { label: "مدير مشروع", color: "bg-purple-50 text-purple-800 border-purple-200" };
      default: return { label: role, color: "bg-gray-100 text-gray-700 border-gray-300" };
    }
  };

  return (
    <AppLayout title="إدارة المستخدمين والصلاحيات">
      <div className="space-y-6">
        {/* 1. Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-content">إدارة المستخدمين</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-container text-primary">
                {users.length} مستخدم
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => { setEditingUser(null); setIsModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2.5 text-white text-xs font-bold rounded-xl shadow-sm hover:opacity-90"
              style={{ backgroundColor: "var(--theme-primary)" }}
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة مستخدم</span>
            </button>
          </div>
        </div>

        {/* 2. Search */}
        <div className="bg-surface-card p-4 rounded-2xl border border-border shadow-sm">
          <div className="relative">
            <Search className="w-4 h-4 absolute top-3.5 right-3.5 text-content-muted" />
            <input
              type="text"
              placeholder="بحث بالاسم أو البريد..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 bg-surface-muted border border-border rounded-xl text-xs focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* 3. Table */}
        <div className="bg-surface-card rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-surface-muted text-content-secondary border-b border-border">
                <tr>
                  <th className="py-3.5 px-4">المستخدم</th>
                  <th className="py-3.5 px-4">الاتصال</th>
                  <th className="py-3.5 px-4">المسمى الوظيفي</th>
                  <th className="py-3.5 px-4">الصلاحية</th>
                  <th className="py-3.5 px-4 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr><td colSpan={5} className="py-8 text-center text-content-muted"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                ) : filteredUsers.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-content-muted">لا يوجد مستخدمون</td></tr>
                ) : (
                  filteredUsers.map((user) => {
                    const badge = getRoleBadge(user.role);
                    return (
                      <tr key={user.id} className="hover:bg-surface-muted/70 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl text-white font-bold flex items-center justify-center text-xs" style={{ backgroundColor: "var(--theme-primary)" }}>
                              {getInitials(user.name)}
                            </div>
                            <div>
                              <div className="font-bold text-content">{user.name}</div>
                              <div className="text-[11px] text-content-muted font-mono">{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-content-secondary">
                          {user.phone || "—"}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-content">
                          {user.jobTitle || "—"}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${badge.color}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button onClick={() => openEditModal(user)} title="تعديل" className="p-1.5 hover:bg-surface-muted rounded-lg text-content-secondary hover:text-primary transition">
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => handleDeleteUser(user.id)} title="حذف" className="p-1.5 hover:bg-red-50 rounded-lg text-content-muted hover:text-red-600 transition">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      <AddUserModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingUser(null); }}
        onSave={handleSaveUser}
        editingUser={editingUser}
      />
    </AppLayout>
  );
}