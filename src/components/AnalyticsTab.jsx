import { useEffect, useState } from "react";
import { fetchPlatformStats } from "../utils/storage";
import { migrateLegacyData } from "../utils/migration";
import { Loading } from "../components/Loading.jsx";

function AnalyticsTab({ subjects }) {
  const [platformStats, setPlatformStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [migrating, setMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const stats = await fetchPlatformStats();
        setPlatformStats(stats);
      } catch (error) {
        console.error("تعذر جلب إحصائيات المنصة:", error);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) return <Loading text="جاري تحميل الإحصائيات..." />;

  const totalStudents = platformStats?.studentCount || 0;
  const totalSubjects = subjects.length;
  const availableSubjects = subjects.filter(
    (s) => s.status === "available"
  ).length;
  const totalLessons = subjects.reduce(
    (sum, s) =>
      sum + (s.units || []).reduce((uSum, u) => uSum + (u.lessons?.length || 0), 0),
    0
  );
  const totalQuizzes = subjects.reduce(
    (sum, s) =>
      sum +
      (s.units || []).reduce(
        (uSum, u) =>
          uSum +
          (u.lessons?.reduce((lSum, l) => lSum + (l.quiz?.length || 0), 0) || 0),
        0
      ),
    0
  );

  const statCards = [
    { label: "إجمالي الطلاب", value: totalStudents, icon: "👨‍🎓", color: "#2563eb" },
    { label: "إجمالي المواد", value: totalSubjects, icon: "📚", color: "#8b5cf6" },
    { label: "مواد متاحة", value: availableSubjects, icon: "✅", color: "#16a34a" },
    { label: "إجمالي الدروس", value: totalLessons, icon: "🎥", color: "#0891b2" },
    { label: "إجمالي الأسئلة", value: totalQuizzes, icon: "📝", color: "#ec4899" },
  ];

  async function handleMigration() {
    if (!window.confirm("هل تريد ترحيل البيانات القديمة؟ هذه العملية تنقل روابط الفيديو والـ PDF وإجابات الاختبارات إلى مجموعات محمية.")) return;
    setMigrating(true);
    setMigrationResult(null);
    try {
      const result = await migrateLegacyData(subjects);
      setMigrationResult(result);
    } catch (error) {
      setMigrationResult({ errors: [error.message] });
    } finally {
      setMigrating(false);
    }
  }

  return (
    <div>
      <h1>📊 إحصائيات المنصة</h1>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "16px",
          marginTop: "24px",
        }}
      >
        {statCards.map((card) => (
          <div
            key={card.label}
            style={{
              background: "#fff",
              borderRadius: "12px",
              padding: "20px",
              border: "1px solid #e2e8f0",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "32px", marginBottom: "8px" }}>
              {card.icon}
            </div>
            <div
              style={{
                fontSize: "28px",
                fontWeight: "bold",
                color: card.color,
              }}
            >
              {card.value}
            </div>
            <div style={{ color: "#64748b", fontSize: "14px", marginTop: "4px" }}>
              {card.label}
            </div>
          </div>
        ))}
      </div>

      {/* تفاصيل المواد */}
      <div style={{ marginTop: "40px" }}>
        <h2>تفاصيل المواد الدراسية</h2>
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              marginTop: "16px",
            }}
          >
            <thead>
              <tr style={{ background: "#f1f5f9" }}>
                <th style={{ padding: "12px", textAlign: "right", borderBottom: "1px solid #e2e8f0" }}>المادة</th>
                <th style={{ padding: "12px", borderBottom: "1px solid #e2e8f0" }}>الحالة</th>
                <th style={{ padding: "12px", borderBottom: "1px solid #e2e8f0" }}>الدروس</th>
                <th style={{ padding: "12px", borderBottom: "1px solid #e2e8f0" }}>الأسئلة</th>
                <th style={{ padding: "12px", borderBottom: "1px solid #e2e8f0" }}>الوصول</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((subject) => {
                const allLessons = (subject.units || []).flatMap((u) => u.lessons || []);
                const quizCount = allLessons.reduce(
                  (sum, l) => sum + (l.quiz?.length || 0),
                  0
                );
                const lessonCount = allLessons.length;
                const unitCount = (subject.units || []).length;
                return (
                  <tr key={subject.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px", textAlign: "right" }}>
                      {subject.icon} {subject.name}
                    </td>
                    <td style={{ padding: "12px", textAlign: "center" }}>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          background:
                            subject.status === "available" ? "#dcfce7" : "#fef3c7",
                          color:
                            subject.status === "available" ? "#16a34a" : "#b45309",
                        }}
                      >
                        {subject.status === "available" ? "متاح" : "قريباً"}
                      </span>
                    </td>
                    <td style={{ padding: "12px", textAlign: "center" }}>
                      {unitCount} وحدة / {lessonCount} درس
                    </td>
                    <td style={{ padding: "12px", textAlign: "center" }}>
                      {quizCount}
                    </td>
                    <td style={{ padding: "12px", textAlign: "center" }}>
                      {subject.access === "premium" ? "💎 Premium" : "🆓 مجاني"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ترحيل البيانات القديمة */}
      <div style={{ marginTop: "40px" }}>
        <h2>🔄 ترحيل البيانات</h2>
        <p style={{ color: "#64748b", fontSize: "14px", marginTop: "8px" }}>
          هذه الأداة تنقل روابط الفيديو والـ PDF وإجابات الاختبارات من المواد الدراسية إلى مجموعات محمية في Firestore.
          استخدمها مرة واحدة فقط بعد تحديث الكود.
        </p>
        <button
          type="button"
          onClick={handleMigration}
          disabled={migrating}
          style={{
            marginTop: "12px",
            padding: "10px 24px",
            background: migrating ? "#94a3b8" : "#f59e0b",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: migrating ? "not-allowed" : "pointer",
            fontWeight: "bold",
          }}
        >
          {migrating ? "جاري الترحيل..." : "بدء الترحيل"}
        </button>

        {migrationResult && (
          <div style={{
            marginTop: "16px",
            padding: "16px",
            borderRadius: "8px",
            background: migrationResult.errors?.length > 0 ? "#fef2f2" : "#f0fdf4",
            border: `1px solid ${migrationResult.errors?.length > 0 ? "#fecaca" : "#bbf7d0"}`,
          }}>
            <p style={{ fontWeight: "bold", marginBottom: "8px" }}>نتيجة الترحيل:</p>
            <p>✅ وسائط تم ترحيلها: {migrationResult.mediaMigrated || 0}</p>
            <p>✅ إجابات اختبارات تم نسخها (احتياطي): {migrationResult.quizAnswersMigrated || 0}</p>
            {migrationResult.errors?.length > 0 && (
              <div style={{ marginTop: "8px", color: "#dc2626" }}>
                <p style={{ fontWeight: "bold" }}>أخطاء:</p>
                {migrationResult.errors.map((err, i) => (
                  <p key={i} style={{ fontSize: "13px", margin: "4px 0" }}>• {err}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default AnalyticsTab;
