import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getStudentData, fetchPlatformSubjects } from "../utils/storage";
import { isSubscriptionActive } from "../utils/studentRepository";
import { stageOptions } from "../utils/educationConstants";
import initialSubjectsData from "../data/subjectsData.js";
import { Loading } from "../components/Loading.jsx";
import "../styles/Dashboard.css";

// حساب نسبة التقدم لمادة (يعتمد على إكمال الدروس)
function getSubjectProgressFor(subject, student) {
  const allLessons = (subject.units || []).flatMap((u) => u.lessons || []);
  if (allLessons.length === 0) return 0;

  const completedCount = allLessons.filter((lesson) =>
    student?.completedLessonIds?.includes(
      `${subject.id}:${lesson.id}`
    )
  ).length;

  return Math.round((completedCount / allLessons.length) * 100);
}

function Dashboard() {
  const [student, setStudent] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [studentData, subjectsList] = await Promise.all([
          getStudentData(),
          fetchPlatformSubjects(initialSubjectsData),
        ]);

        setStudent(studentData);
        setSubjects(
          subjectsList.filter((s) => s.status === "available")
        );
      } catch (error) {
        console.error("خطأ في جلب بيانات لوحة التحكم:", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // آخر مادة درسها الطالب (عندها تقدم) — لا يمكنه التغيير حسب حالة التحميل
  const lastStudied = useMemo(() => {
    if (!student || !student.completedLessonIds?.length) return null;
    const withProgress = subjects
      .map((s) => ({ ...s, progress: getSubjectProgressFor(s, student) }))
      .filter((s) => s.progress > 0)
      .sort((a, b) => b.progress - a.progress);
    return withProgress[0] || null;
  }, [student, subjects]);

  if (loading || !student) {
    return <Loading text="جاري تحميل لوحة التحكم... 📊" />;
  }

  const xpPercentage = Math.min(
    (student.xp / student.nextLevelXP) * 100,
    100
  );

  const isActive = isSubscriptionActive(student);
  const stageLabel = stageOptions[student.stage]?.label || "غير محدد";

  return (
    <div className="dashboard-container" dir="rtl">

      {/* رأس لوحة التحكم */}
      <div className="dashboard-header">
        <div className="dashboard-header-top">
          <div>
            <h1>أهلاً بك مجدداً، {student.name} 👋</h1>
            <p>تابع تقدمك الدراسي وتحدّ إنجازاتك اليومية!</p>
          </div>
          <div className="dashboard-student-badge">
            <span className="badge-stage">{stageLabel}</span>
            <span className="badge-grade">{student.grade}</span>
            <span className={`badge-subscription ${isActive ? "active" : "free"}`}>
              {isActive ? "💎 مشترك" : "🆓 مجاني"}
            </span>
          </div>
        </div>
      </div>

      {/* كمل “أكمل من حيث توقفت” */}
      {lastStudied && (
        <div className="continue-learning-card">
          <div className="continue-content">
            <span className="continue-icon">📖</span>
            <div>
              <p className="continue-label">أكمل من حيث توقفت</p>
              <h3>{lastStudied.icon} {lastStudied.name}</h3>
              <p className="continue-progress">نسبة الإنجاز: {lastStudied.progress}%</p>
            </div>
          </div>
          <Link to={`/subject/${lastStudied.id}`} className="continue-btn">
            متابعة الدراسة ←
          </Link>
        </div>
      )}

      {/* قسم المستوى والـ XP */}
      <div className="level-card">
        <div className="level-badge">
          <span className="level-number">{student.level}</span>
          <span className="level-text">المستوى</span>
        </div>
        <div className="xp-info">
          <h3>مسار الخبرة والترقية</h3>
          <p>
            {student.xp} / {student.nextLevelXP} XP (متبقي{" "}
            {student.nextLevelXP - student.xp} XP للمستوى التالي)
          </p>
          <div className="xp-bar-container">
            <div
              className="xp-bar-fill"
              style={{ width: `${xpPercentage}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* بطاقات الإحصائيات السريعة */}
      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-icon">📚</div>
          <div className="stat-content">
            <h4>الدروس المكتملة</h4>
            <p className="stat-number">{student.completedLessons}</p>
          </div>
        </div>

        <div className="stat-card green">
          <div className="stat-icon">✍️</div>
          <div className="stat-content">
            <h4>الاختبارات المجتازة</h4>
            <p className="stat-number">{student.completedQuizzes}</p>
          </div>
        </div>

        <div className="stat-card purple">
          <div className="stat-icon">🎯</div>
          <div className="stat-content">
            <h4>متوسط الدرجات</h4>
            <p className="stat-number">{student.averageScore}%</p>
          </div>
        </div>

        <div className="stat-card orange">
          <div className="stat-icon">🏆</div>
          <div className="stat-content">
            <h4>آخر نتيجة</h4>
            <p className="stat-number">{student.lastScore}</p>
          </div>
        </div>
      </div>

      {/* قسم تقدم المواد الدراسية - ديناميكي */}
      <div className="subjects-progress-section">
        <h3>📊 نسبة تقدمك في المواد الدراسية</h3>

        {subjects.length === 0 ? (
          <p style={{ color: "#64748b", padding: "20px" }}>
            لا توجد مواد متاحة حالياً. تابعنا لإطلاق محتوى جديد!
          </p>
        ) : (
          <div className="progress-grid">
            {subjects.map((subject) => {
              const progress = getSubjectProgressFor(subject, student);
              return (
                <div className="progress-item" key={subject.id}>
                  <div className="progress-labels">
                    <span>
                      {subject.icon} {subject.name}
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
