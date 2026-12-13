"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles, Search, LayoutGrid, List, Layers, Trash2, Edit2, Loader2
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProjectModal, ProjectData } from "@/components/projects/ProjectModal";
import { cn } from "@/lib/utils";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [currentPage, setCurrentPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectData | null>(null);
  const router = useRouter();

  // 1. جلب المشاريع من الـ API
  const fetchProjects = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // 2. الحفظ (إضافة / تعديل)
  const handleSaveProject = async (data: ProjectData) => {
    try {
      const url = editingProject ? `/api/projects/${editingProject.id}` : "/api/projects";
      const method = editingProject ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error);
      }

      setIsModalOpen(false);
      setEditingProject(null);
      await fetchProjects(); // تحديث القائمة
    } catch (error: any) {
      alert(error.message);
    }
  };

  // 3. الحذف
  const handleDeleteProject = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا المشروع نهائياً؟")) return;

    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      await fetchProjects();
    } else {
      alert("فشل حذف المشروع");
    }
  };
const handleEditProject = (project: any) => {
  // تحويل البيانات القادمة من قاعدة البيانات إلى الشكل الذي يتوقعه الـ Modal
  const formattedProject = {
    id: project.id,
    code: project.code,
    name: project.name,
    description: project.description || "",
    category: project.category || "إسكان وترميم",
    projectNature: project.projectNature || "تنموي",
    fiscalYear: project.fiscalYear || "",
    startDate: project.startDate ? project.startDate.split("T")[0] : "",
    endDate: project.endDate ? project.endDate.split("T")[0] : "",
    budget: Number(project.budget),
    status: project.status,
    managerId: project.managerId || "", // 👈 جلب الـ ID الخاص بالمدير
    accountantId: project.accountantId || "", // 👈 جلب الـ ID الخاص بالمحاسب
    accountChartIds: project.accountCharts?.map((acc: any) => acc.id) || [], // 👈 استخراج IDs الحسابات
    attachments: project.attachments || [],
  };

  setEditingProject(formattedProject);
  setIsModalOpen(true);
};
  const getBadgeColors = (color: string) => {
    switch (color) {
      case "amber": return "bg-amber-50 text-amber-800 border-amber-200";
      case "blue": return "bg-blue-50 text-blue-800 border-blue-200";
      case "rose": return "bg-rose-50 text-rose-800 border-rose-200";
      case "indigo": return "bg-indigo-50 text-indigo-800 border-indigo-200";
      default: return "bg-emerald-50 text-emerald-800 border-emerald-200";
    }
  };

  const filteredProjects = projects.filter((p) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
  });

  return (
    <AppLayout title="إدارة المشاريع والبرامج التنموية">
      <div className="space-y-4 sm:space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-content">إدارة المشاريع والبرامج</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold bg-primary-container text-primary">
                {projects.length} مشاريع
              </span>
            </div>
          </div>
          <button
            onClick={() => router.push("/projects/new")}
            className="flex items-center justify-center gap-2 px-4 py-2 text-primary-on text-xs font-bold rounded-xl shadow-sm transition hover:opacity-90"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            <Sparkles className="w-4 h-4" />
            <span>إنشاء مشروع جديد</span>
          </button>
        </div>

        {/* Filters & Search */}
        <div className="bg-surface-card p-3 sm:p-4 rounded-xl border border-border shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute top-3 right-3 text-content-muted" />
            <input
              type="text"
              placeholder="ابحث بالاسم، أو كود المشروع..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-9 pl-3 py-2 bg-surface-muted border border-border rounded-lg text-xs focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-border rounded-lg overflow-hidden bg-surface-muted p-0.5">
              <button onClick={() => setViewMode("grid")} className={cn("p-1.5 rounded-md transition", viewMode === "grid" ? "bg-surface-card shadow text-primary" : "text-content-muted")}>
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button onClick={() => setViewMode("table")} className={cn("p-1.5 rounded-md transition", viewMode === "table" ? "bg-surface-card shadow text-primary" : "text-content-muted")}>
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Display Area */}
        {isLoading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-surface-card rounded-xl border border-border border-dashed p-12 text-center flex flex-col items-center justify-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-surface-muted flex items-center justify-center">
              <LayoutGrid className="w-8 h-8 text-content-muted" />
            </div>
            <h3 className="text-lg font-bold text-content">لا توجد مشاريع</h3>
            <p className="text-sm text-content-secondary max-w-sm">
              {searchTerm ? "لم يتم العثور على مشاريع تطابق بحثك." : "لم تقم بإضافة أي مشاريع بعد. ابدأ بإنشاء مشروعك الأول الآن."}
            </p>
            {!searchTerm && (
              <button onClick={() => router.push("/projects/new")} className="mt-4 px-4 py-2 text-white text-xs font-bold rounded-xl" style={{ backgroundColor: "var(--theme-primary)" }}>
                + إنشاء مشروع جديد
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((project) => (
              <div key={project.id} className="bg-surface-card rounded-xl border border-border shadow-sm flex flex-col justify-between overflow-hidden group">
                <div className="p-4 space-y-3">
                  <h2 className="text-sm font-bold text-content group-hover:text-primary transition leading-snug">{project.name}</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-container text-primary border border-primary/20">
                      {project.status === "ACTIVE" ? "نشط" : project.status === "COMPLETED" ? "مكتمل" : project.status === "ON_HOLD" ? "متوقف" : "ملغى"}
                    </span>
                    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-semibold border", getBadgeColors("emerald"))}>
                      {project.category || "غير مصنف"}
                    </span>
                  </div>
                  <p className="text-xs text-content-secondary line-clamp-2">{project.description || "لا يوجد وصف"}</p>
                  
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
                    <div className="bg-surface-muted p-2 rounded-lg text-[10px]">محاسب: {project.accountant?.name || "—"}</div>
                    <div className="bg-surface-muted p-2 rounded-lg text-[10px]">مدير: {project.manager?.name || "—"}</div>
                  </div>
                </div>
                <div className="px-4 py-2.5 bg-surface-muted border-t border-border flex items-center justify-between">
                  {/* <span className="text-[10px] text-primary font-bold">{project.accountCharts?.length || 0} بند شجرة</span> */}
                  {/* في كرت المشروع (Grid View) */}
<a
  href={`/projects/${project.id}`}
  className="inline-flex items-center gap-1 text-primary font-bold hover:underline transition text-[11px]"
>
  <span>التفاصيل</span>
  {/* <ChevronLeft className="w-3.5 h-3.5" /> */}
</a>
                  <div className="flex gap-1">
                    <button  onClick={() => handleEditProject(project)} className="p-1.5 hover:bg-surface-card rounded-lg text-content-secondary"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => handleDeleteProject(project.id!)} className="p-1.5 hover:bg-red-50 rounded-lg text-content-muted hover:text-danger"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-surface-card rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[800px]">
                <thead className="bg-surface-muted text-content-secondary border-b border-border">
                  <tr>
                    <th className="py-3 px-4">كود المشروع</th>
                    <th className="py-3 px-4">اسم المشروع</th>
                    <th className="py-3 px-4">الحالة</th>
                    <th className="py-3 px-4">الميزانية</th>
                    <th className="py-3 px-4">المدير</th>
                    <th className="py-3 px-4">المحاسب</th>
                    <th className="py-3 px-4 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredProjects.map((project) => (

                    <tr key={project.id} className="hover:bg-surface-muted/50 transition">
                      <td className="py-3 px-4 font-mono font-bold text-content">{project.code}</td>
                      <td className="py-3 px-4 font-bold text-content">{project.name}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-container text-primary border border-primary/20">
                          {project.status === "ACTIVE" ? "نشط" : project.status === "COMPLETED" ? "مكتمل" : project.status === "ON_HOLD" ? "متوقف" : "ملغى"}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-content">
                        {Number(project.budget).toLocaleString()} ج.م
                      </td>
                      <td className="py-3 px-4 text-content-secondary">{project.manager?.name || "—"}</td>
                      <td className="py-3 px-4 text-content-secondary">{project.accountant?.name || "—"}</td>
                      <td className="py-3 px-4 text-center">

                        <div className="inline-flex items-center gap-1">
                          
                          <button onClick={() => { setEditingProject(project); setIsModalOpen(true); }} className="p-1.5 hover:bg-surface-muted rounded-lg text-content-secondary">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDeleteProject(project.id!)} className="p-1.5 hover:bg-red-50 rounded-lg text-content-muted hover:text-danger">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination Mock */}
        <div className="bg-surface-card p-4 rounded-xl border border-border shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-content-secondary">
          <div>
            عرض <strong className="text-content">{filteredProjects.length}</strong> من إجمالي <strong className="text-content">{projects.length}</strong> مشروعاً
          </div>
          <div className="flex items-center gap-1">
            <button disabled={currentPage === 1} className="px-3 py-1.5 rounded-lg border border-border hover:bg-surface-muted disabled:opacity-40 transition">السابق</button>
            <button className="px-3 py-1.5 rounded-lg text-primary-on font-bold" style={{ backgroundColor: "var(--theme-primary)" }}>1</button>
            <button className="px-3 py-1.5 rounded-lg border border-border hover:bg-surface-muted transition">التالي</button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <ProjectModal 
        isOpen={isModalOpen} 
        onClose={() => { setIsModalOpen(false); setEditingProject(null); }} 
        onSave={handleSaveProject} 
        editingProject={editingProject} 
      />
    </AppLayout>
  );
}