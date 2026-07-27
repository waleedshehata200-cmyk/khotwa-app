// src/pages/Profile.jsx
import { useState, useEffect } from "react";
import { getStudentData, saveStudentData } from "../utils/storage";
import { Loading } from "../components/Loading.jsx";
import "../styles/Profile.css";

const stageOptions = {
  prep: {
    label: "المرحلة الإعدادية",
    grades: [
      "الصف الأول الإعدادي",
      "الصف الثاني الإعدادي",
      "الصف الثالث الإعدادي",
    ],
  },
  secondary: {
    label: "المرحلة الثانوية",
    grades: [
      "الصف الأول الثانوي",
      "الصف الثاني الثانوي",
      "الصف الثالث الثانوي",
    ],
  },
};

function getStageFromGrade(grade) {
  if (!grade) return "secondary";
  if (grade.includes("إعدادي")) return "prep";
  return "secondary";
}

const allAchievements = [
  { key: "firstLesson", icon: "🏁", title: "الخطوة الأولى", desc: "إكمال أول درس بنجاح في المنصة." },
  { key: "firstQuiz", icon: "✍️", title: "أول اختبار", desc: "إكمال أول اختبار بنجاح." },
  { key: "studySevenDays", icon: "🔥", title: "نجم الالتزام", desc: "الدراسة والمذاكرة لمدة 7 أيام متتالية." },
  { key: "tenLessons", icon: "📚", title: "باحث مجتهد", desc: "إتمام دراسة ومراجعة 10 دروس كاملة." },
  { key: "fiftyLessons", icon: "🎯", title: "خبير المناهج", desc: "إتمام دراسة ومراجعة 50 درساً كاملاً." },
  { key: "quizExcellence", icon: "⭐", title: "نجم الاختبارات", desc: "الحصول على 90% أو أكثر في أي اختبار." },
  { key: "unitComplete", icon: "📖", title: "منهي الوحدات", desc: "إكمال جميع دروس وحدة كاملة." },
  { key: "subjectMaster", icon: "👑", title: "بطل المادة", desc: "إنهاء جميع اختبارات مادة واحدة بنجاح." },
  { key: "levelTen", icon: "🛡️", title: "الأسطورة الحية", desc: "الارتقاء والوصول إلى المستوى 10." },
];

function Profile() {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState("secondary");
  const [grade, setGrade] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await getStudentData();
        if (data) {
          setStudent(data);
          setName(data.name || "");
          setEmail(data.email || "");
          const detectedStage = getStageFromGrade(data.grade);
          setStage(detectedStage);
          setGrade(data.grade || stageOptions[detectedStage].grades[0]);
        }
      } catch (error) {
        console.error("خطأ في جلب بيانات الملف الشخصي:", error);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  function handleStageChange(newStage) {
    setStage(newStage);
    setGrade(stageOptions[newStage].grades[0]);
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError("");
    try {
      const updatedStudent = {
        ...student,
        name: name.trim(),
        grade: grade,
        stage: stage,
      };
      await saveStudentData(updatedStudent);
      setStudent(updatedStudent);
      setIsEditing(false);
      alert("تم حفظ البيانات الشخصية بنجاح!");
    } catch (error) {
      console.error("خطأ أثناء حفظ البيانات:", error);
      setSaveError("حدث خطأ أثناء الحفظ، حاول مرة أخرى.");
    }
  };

  if (loading || !student) {
    return <Loading text="جاري تحميل الملف الشخصي... 👤" />;
  }

  const subscriptionLabel =
    student.subscription?.status === "active"
      ? "🟢 مشترك (Premium)"
      : "🆓 حساب مجاني";

  return (
    <div className="profile-container" dir="rtl">

      {/* القسم العلوي: الكارت التعريفي */}
      <div className="profile-card-header">
        <div className="avatar-container">
          <div className="profile-avatar">👨‍🎓</div>
          <span className="badge-level-tag">مستوى {student.level}</span>
        </div>
        <div className="profile-main-info">
          <h2>{student.name}</h2>
          <p className="student-grade-text">⚡ {student.grade}</p>
          <p style={{ fontSize: "14px", color: "#64748b", marginTop: "4px" }}>
            {subscriptionLabel}
          </p>
        </div>
      </div>

      <div className="profile-grid-sections">

        {/* القسم الأيمن: تعديل وعرض البيانات الشخصية */}
        <div className="profile-section-box">
          <h3>👤 البيانات الشخصية</h3>

          {!isEditing ? (
            <div className="profile-info-display">
              <p><strong>الاسم بالكامل:</strong> {student.name}</p>
              <p><strong>البريد الإلكتروني:</strong> {student.email || "لا يوجد بريد إلكتروني مسجل"}</p>
              <p><strong>المرحلة:</strong> {stageOptions[student.stage || "secondary"]?.label}</p>
              <p><strong>الصف الدراسي:</strong> {student.grade}</p>
              <button className="btn-edit" onClick={() => setIsEditing(true)}>📝 تعديل البيانات</button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="profile-form-edit">
              <div className="form-group">
                <label>الاسم بالكامل:</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>البريد الإلكتروني:</label>
                <input type="email" value={email} disabled style={{ opacity: 0.6, cursor: "not-allowed" }} />
                <small style={{ color: "#94a3b8", fontSize: "12px" }}>لا يمكن تعديل البريد الإلكتروني من هنا. تواصل معنا لتغييره.</small>
              </div>
              <div className="form-group">
                <label>المرحلة:</label>
                <select value={stage} onChange={(e) => handleStageChange(e.target.value)}>
                  <option value="prep">المرحلة الإعدادية</option>
                  <option value="secondary">المرحلة الثانوية</option>
                </select>
              </div>
              <div className="form-group">
                <label>الصف الدراسي:</label>
                <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                  {stageOptions[stage].grades.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              {saveError && (
                <p style={{ color: "#ef4444", fontSize: "14px" }}>{saveError}</p>
              )}

              <div className="form-actions-buttons">
                <button type="submit" className="btn-save">💾 حفظ التغييرات</button>
                <button type="button" className="btn-cancel" onClick={() => setIsEditing(false)}>إلغاء</button>
              </div>
            </form>
          )}
        </div>

        {/* القسم الأيسر: لوحة الإنجازات والأوسمة */}
        <div className="profile-section-box">
          <h3>🏆 لوحة الإنجازات والأوسمة</h3>
          <div className="achievements-list-grid">
            {allAchievements.map((ach) => {
              const unlocked = student.achievements?.[ach.key] === true;
              return (
                <div key={ach.key} className={`achievement-item-card ${unlocked ? "unlocked" : "locked"}`}>
                  <div className="achievement-badge-icon">{ach.icon}</div>
                  <div className="achievement-details-text">
                    <h4>{ach.title}</h4>
                    <p>{ach.desc}</p>
                    <span className="status-tag">
                      {unlocked ? "🔓 تم الفتح" : "🔒 مغلق"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}

export default Profile;
