import "../styles/SubjectDetails.css";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import subjectsData from "../data/subjectsData";
import { fetchPlatformSubjects } from "../utils/storage";
import { getStudent } from "../services/studentService";
import { isSubscriptionActive, canAccessSubject } from "../utils/studentRepository";
import { Loading } from "../components/Loading.jsx";

function SubjectDetails() {
  const { id } = useParams();
  const [subjects, setSubjects] = useState(subjectsData);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedUnit, setExpandedUnit] = useState(null);

  useEffect(() => {
    Promise.all([
      fetchPlatformSubjects(subjectsData).then(setSubjects),
      getStudent()
        .then(setStudent)
        .catch((error) => {
          console.error("تعذر تحميل بيانات الطالب:", error);
        }),
    ]).finally(() => setLoading(false));
  }, []);

  const subject = subjects.find(
    (item) => String(item.id) === String(id)
  );

  if (loading) {
    return <Loading text="جاري تحميل المادة..." />;
  }

  if (!subject) {
    return (
      <div className="page" dir="rtl" style={{ textAlign: "center", padding: "60px" }}>
        <h2>المادة غير موجودة</h2>
        <p style={{ color: "#64748b" }}>تأكد من الرابط أو اختر مادة من صفحة المواد.</p>
      </div>
    );
  }

  const isPremiumLocked = !canAccessSubject(student, subject);

  const units = subject.units || [];
  const totalLessons = units.reduce(
    (acc, u) => acc + (u.lessons || []).length,
    0
  );

  return (
    <div className="page" dir="rtl">
      <h1>
        {subject.icon} {subject.name}
      </h1>
      <p style={{ color: "#64748b", marginBottom: "20px" }}>
        {subject.description}
      </p>

      {isPremiumLocked ? (
        <div
          style={{
            background: "#fff7ed",
            border: "1px solid #fed7aa",
            borderRadius: "12px",
            padding: "24px",
            textAlign: "center",
            marginTop: "20px",
            maxWidth: "500px",
            margin: "20px auto",
          }}
        >
          <h2 style={{ color: "#c2410c" }}>
            🔒 هذه المادة تتطلب اشتراكًا
          </h2>
          <p style={{ color: "#7c2d12", marginTop: "8px" }}>
            اشترك في الباقة المناسبة للوصول إلى كل الدروس والاختبارات.
          </p>
          <Link
            to="/subscription"
            style={{
              display: "inline-block",
              marginTop: "16px",
              padding: "10px 20px",
              background: "#f59e0b",
              color: "#fff",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "bold",
            }}
          >
            عرض الباقات والاشتراك
          </Link>
        </div>
      ) : (
        <>
          <h2>
            الوحدات والدروس ({units.length} وحدة — {totalLessons} درس)
          </h2>

          {units.length === 0 ? (
            <p style={{ color: "#64748b", padding: "20px" }}>
              لا توجد وحدات متاحة حالياً في هذه المادة.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "20px" }}>
              {units.map((unit, uIdx) => {
                const isExpanded =
                  expandedUnit === unit.id ||
                  (expandedUnit === null && uIdx === 0);

                const unitLessons = unit.lessons || [];
                const completedInUnit = unitLessons.filter((l) =>
                  student?.completedLessonIds?.includes(
                    `${subject.id}:${l.id}`
                  )
                ).length;
                const unitProgress =
                  unitLessons.length > 0
                    ? Math.round((completedInUnit / unitLessons.length) * 100)
                    : 0;

                return (
                  <div
                    key={unit.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "16px",
                      overflow: "hidden",
                      background: "#fff",
                    }}
                  >
                    {/* Unit Header */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUnit(isExpanded ? null : unit.id)
                      }
                      style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "18px 20px",
                        background: isExpanded ? "#f0f9ff" : "#f8fafc",
                        border: "none",
                        cursor: "pointer",
                        textAlign: "right",
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            margin: 0,
                            color: "#1e293b",
                            fontSize: "18px",
                          }}
                        >
                          📂 الوحدة {uIdx + 1}: {unit.name}
                        </h3>
                        <p
                          style={{
                            margin: "4px 0 0",
                            color: "#64748b",
                            fontSize: "13px",
                          }}
                        >
                          {unitLessons.length} درس — تقدم {unitProgress}%
                        </p>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        {/* Progress bar */}
                        <div
                          style={{
                            width: "60px",
                            height: "6px",
                            background: "#e2e8f0",
                            borderRadius: "3px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${unitProgress}%`,
                              height: "100%",
                              background: "#2563eb",
                              borderRadius: "3px",
                            }}
                          />
                        </div>
                        <span style={{ fontSize: "18px", color: "#64748b" }}>
                          {isExpanded ? "▲" : "▼"}
                        </span>
                      </div>
                    </button>

                    {/* Lessons */}
                    {isExpanded && (
                      <div style={{ padding: "0 16px 16px" }}>
                        {unitLessons.length === 0 ? (
                          <p
                            style={{
                              color: "#94a3b8",
                              textAlign: "center",
                              padding: "16px",
                            }}
                          >
                            لا توجد دروس في هذه الوحدة بعد.
                          </p>
                        ) : (
                          <div className="lessons-grid">
                            {unitLessons.map((lesson, lIdx) => {
                              const isCompleted =
                                student?.completedLessonIds?.includes(
                                  `${subject.id}:${lesson.id}`
                                );

                              return (
                                <div
                                  className="lesson-card"
                                  key={lesson.id}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                    }}
                                  >
                                    <h3>
                                      {lIdx + 1}. {lesson.title}
                                    </h3>
                                    {isCompleted && (
                                      <span
                                        style={{
                                          color: "#16a34a",
                                          fontSize: "20px",
                                        }}
                                      >
                                        ✅
                                      </span>
                                    )}
                                  </div>

                                  <p>⏱️ {lesson.duration}</p>

                                  <div
                                    style={{
                                      display: "flex",
                                      gap: "8px",
                                      flexWrap: "wrap",
                                      marginTop: "10px",
                                    }}
                                  >
                                    <Link
                                      to={`/subject/${subject.id}/lesson/${lesson.id}`}
                                      className="lesson-btn"
                                    >
                                      🎥 مشاهدة الدرس
                                    </Link>

                                    <Link
                                      to={`/subject/${subject.id}/lesson/${lesson.id}/quiz`}
                                      className="lesson-btn"
                                    >
                                      📝 بدء الاختبار
                                    </Link>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default SubjectDetails;
