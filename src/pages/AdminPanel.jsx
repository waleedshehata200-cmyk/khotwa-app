import { useEffect, useRef, useState } from "react";
import initialSubjectsData from "../data/subjectsData";
import {
  savePlatformSubjects,
  fetchPlatformSubjects,
  saveSubjectToPlatform,
  deleteSubjectFromPlatform,
} from "../utils/storage";
import { useAdminRole } from "../contexts/useAdminRole.js";
import { getAllowedTabs, canManageAdmins } from "../utils/adminPermissions.js";
import "../styles/AdminPanel.css";

// Admin tab components
import AdminSubjectsTab from "../components/admin/AdminSubjectsTab.jsx";
import AdminUnitsTab from "../components/admin/AdminUnitsTab.jsx";
import AdminQuizzesTab from "../components/admin/AdminQuizzesTab.jsx";
import AdminPlansTab from "../components/admin/AdminPlansTab.jsx";
import AdminRequestsTab from "../components/admin/AdminRequestsTab.jsx";
import AdminManagementTab from "../components/admin/AdminManagementTab.jsx";
import AnalyticsTab from "../components/AnalyticsTab.jsx";

const TAB_LABELS = {
  subjects: "إدارة المواد",
  units: "الوحدات والدروس",
  quizzes: "الاختبارات",
  subscriptions: "الاشتراكات",
  requests: "طلبات الاشتراك",
  analytics: "الإحصائيات",
  admins: "إدارة الأدمنز",
};

function AdminPanel() {
  const { adminRole } = useAdminRole();
  const allowedTabs = getAllowedTabs(adminRole);
  const showAdminsTab = canManageAdmins(adminRole);

  const [activeTab, setActiveTab] = useState(() => {
    return allowedTabs.length > 0 ? allowedTabs[0] : "";
  });
  const [subjects, setSubjects] = useState(initialSubjectsData);
  const [dataLoaded, setDataLoaded] = useState(false);

  useEffect(() => {
    fetchPlatformSubjects(initialSubjectsData).then((loaded) => {
      setSubjects(loaded);
      setDataLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs.length > 0 ? allowedTabs[0] : "");
    }
  }, [allowedTabs, activeTab]);

  const prevSubjectsRef = useRef(null);

  useEffect(() => {
    // لو البيانات لسه ما اتحملتش من Firestore، متعملش حاجة
    if (!dataLoaded) return;

    // لو دي أول مرة بعد التحميل، بس نخزن المرجع
    if (prevSubjectsRef.current === null) {
      prevSubjectsRef.current = subjects;
      return;
    }

    const prev = prevSubjectsRef.current || [];
    const prevById = new Map(prev.map((s) => [String(s.id), s]));
    const currentById = new Map(subjects.map((s) => [String(s.id), s]));

    // احفظ فقط المواد المتغيرة فعلاً (منع إعادة كتابة كل المواد في كل تعديل)
    subjects.forEach((subject) => {
      const oldSubject = prevById.get(String(subject.id));
      if (!oldSubject || JSON.stringify(oldSubject) !== JSON.stringify(subject)) {
        saveSubjectToPlatform(subject);
      }
    });

    // حذف المواد المحذوفة من Firestore
    prev.forEach((s) => {
      if (!currentById.has(String(s.id))) {
        deleteSubjectFromPlatform(s.id);
      }
    });

    // احفظ القائمة الكاملة محلياً كـ cache
    savePlatformSubjects(subjects);

    prevSubjectsRef.current = subjects;
  }, [subjects, dataLoaded]);

  if (allowedTabs.length === 0) {
    return (
      <main className="admin-container" dir="rtl">
        <section className="admin-content">
          <div className="admin-empty-state">
            <h2>لا توجد صلاحيات</h2>
            <p>حسابك ليس لديه صلاحية للوصول إلى لوحة الإدارة.</p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-container" dir="rtl">
      <aside className="admin-sidebar">
        <h2>لوحة الإدارة</h2>
        {allowedTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </aside>

      <section className="admin-content">
        {activeTab === "subjects" && (
          <AdminSubjectsTab subjects={subjects} onSubjectsChange={setSubjects} />
        )}
        {activeTab === "units" && (
          <AdminUnitsTab subjects={subjects} onSubjectsChange={setSubjects} />
        )}
        {activeTab === "quizzes" && (
          <AdminQuizzesTab subjects={subjects} onSubjectsChange={setSubjects} />
        )}
        {activeTab === "subscriptions" && (
          <AdminPlansTab />
        )}
        {activeTab === "requests" && (
          <AdminRequestsTab />
        )}
        {activeTab === "analytics" && (
          <AnalyticsTab subjects={subjects} />
        )}
        {activeTab === "admins" && showAdminsTab && (
          <AdminManagementTab />
        )}
      </section>
    </main>
  );
}

export default AdminPanel;
