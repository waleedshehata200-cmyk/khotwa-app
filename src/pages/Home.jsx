import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import subjectsData from "../data/subjectsData";
import { fetchPlatformSubjects, fetchPlatformStats } from "../utils/storage";
import "../styles/Home.css";

const stages = {
  prep: {
    title: "المرحلة الإعدادية",
    icon: "📚",
    grades: [
      "الصف الأول الإعدادي",
      "الصف الثاني الإعدادي",
      "الصف الثالث الإعدادي",
    ],
  },
  secondary: {
    title: "المرحلة الثانوية",
    icon: "🚀",
    grades: [
      "الصف الأول الثانوي",
      "الصف الثاني الثانوي",
      "الصف الثالث الثانوي",
    ],
  },
};

function Home() {
  const navigate = useNavigate();

  const [selectedStage, setSelectedStage] = useState("secondary");
  const [selectedGrade, setSelectedGrade] = useState("الصف الأول الثانوي");
  const [subjects, setSubjects] = useState(subjectsData);
  const [studentCount, setStudentCount] = useState(0);

  useEffect(() => {
    fetchPlatformSubjects(subjectsData).then(setSubjects);

    // جلب عدد الطلاب المسجلين من مستند الإحصائيات
    fetchPlatformStats()
      .then((stats) => setStudentCount(stats.studentCount || 0))
      .catch(() => {});
  }, []);

  const visibleSubjects = useMemo(() => {
    return subjects.filter((subject) => {
      return (
        subject.stages.includes(selectedStage) &&
        subject.grades.includes(selectedGrade)
      );
    });
  }, [subjects, selectedStage, selectedGrade]);

  const availableSubjects = visibleSubjects.filter(
    (subject) => subject.status === "available"
  );
  const comingSubjects = visibleSubjects.filter(
    (subject) => subject.status !== "available"
  );

  // إحصائيات ديناميكية — فقط اللي عنده قيمة
  const statsItems = useMemo(() => {
    const lessonsCount = subjects.reduce((sum, s) => {
      const unitLessons = (s.units || []).reduce(
        (a, u) => a + (u.lessons || []).length,
        0
      );
      return sum + unitLessons + (s.lessons || []).length;
    }, 0);

    const quizzesCount = subjects.reduce((sum, s) => {
      let count = 0;
      (s.units || []).forEach((u) => {
        (u.lessons || []).forEach((l) => {
          count += (l.quiz || []).length;
        });
      });
      return sum + count;
    }, 0);

    const available = subjects.filter((s) => s.status === "available").length;

    const items = [];
    if (studentCount > 0) items.push({ icon: "👨‍🎓", value: studentCount, label: "طالب مسجل" });
    if (subjects.length > 0) items.push({ icon: "📚", value: subjects.length, label: "مادة دراسية" });
    if (lessonsCount > 0) items.push({ icon: "🎥", value: lessonsCount, label: "درس تعليمي" });
    if (quizzesCount > 0) items.push({ icon: "📝", value: quizzesCount, label: "اختبار" });
    if (available > 0) items.push({ icon: "✅", value: available, label: "مادة متاحة الآن" });

    return items;
  }, [subjects, studentCount]);

  // إحصائيات Hero — نفس المنطق
  const heroStats = useMemo(() => {
    const lessonsCount = subjects.reduce((sum, s) => {
      const unitLessons = (s.units || []).reduce(
        (a, u) => a + (u.lessons || []).length,
        0
      );
      return sum + unitLessons + (s.lessons || []).length;
    }, 0);

    const quizzesCount = subjects.reduce((sum, s) => {
      let count = 0;
      (s.units || []).forEach((u) => {
        (u.lessons || []).forEach((l) => {
          count += (l.quiz || []).length;
        });
      });
      return sum + count;
    }, 0);

    const items = [];
    if (subjects.length > 0) items.push({ value: `${subjects.length}+`, label: "مادة دراسية" });
    if (lessonsCount > 0) items.push({ value: `${lessonsCount}+`, label: "درس ووحدة" });
    if (quizzesCount > 0) items.push({ value: `${quizzesCount}+`, label: "اختبار" });
    if (studentCount > 0) items.push({ value: `${studentCount}+`, label: "طالب مسجل" });

    return items;
  }, [subjects, studentCount]);

  function handleStageChange(stage) {
    setSelectedStage(stage);
    setSelectedGrade(stages[stage].grades[0]);
  }

  function openSubjectsPage() {
    const params = new URLSearchParams({
      stage: selectedStage,
      grade: selectedGrade,
    });
    navigate(`/subjects?${params.toString()}`);
  }

  return (
    <main dir="rtl">
      {/* =================== HERO CREATIVE =================== */}
      <section className="hero-section hero-creative">
        <div className="hero-creative-top">
          <div className="hero-creative-content">
            <span className="hero-creative-tagline">🎓 منصة خطوة التعليمية</span>

            <h1 className="hero-title-creative">
              تعلّم بثقة وحقّق التفوق
              <span className="hero-title-accent"> في دراستك</span>
            </h1>

            <p className="hero-description hero-description-creative">
              منصة تعليمية مصرية لطلاب المرحلتين الإعدادية والثانوية.
              دروس منظمة بالوحدات، فيديوهات شرح، اختبارات تفاعلية،
              ونظام تحفيزي يساعدك تتفوق خطوة بخطوة.
            </p>

            {heroStats.length > 0 && (
              <div className="hero-stats hero-stats-creative">
                {heroStats.map((stat) => (
                  <div className="hero-stat" key={stat.label}>
                    <span className="hero-stat-number">{stat.value}</span>
                    <span className="hero-stat-label">{stat.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="hero-visual" aria-hidden="true">
            <img
              src="/hero-banner.jpg"
              alt="طالب يصعد سلالم خطوة نحو المستقبل"
              className="hero-banner-image"
              width="1408"
              height="768"
              fetchpriority="high"
              decoding="async"
            />
          </div>
        </div>

        <div className="hero-creative-bottom">
          <div className="grade-selector-box">
            <p>اختر مرحلتك وصفك الدراسي للبدء:</p>

            <div className="stage-buttons">
              {Object.entries(stages).map(([stageKey, stage]) => (
                <button
                  type="button"
                  key={stageKey}
                  className={`stage-btn ${selectedStage === stageKey ? "active" : ""}`}
                  onClick={() => handleStageChange(stageKey)}
                >
                  {stage.icon} {stage.title}
                </button>
              ))}
            </div>

            <div className="grade-buttons">
              {stages[selectedStage].grades.map((grade) => (
                <button
                  type="button"
                  key={grade}
                  className={`grade-btn ${selectedGrade === grade ? "active" : ""}`}
                  onClick={() => setSelectedGrade(grade)}
                >
                  {grade}
                </button>
              ))}
            </div>
          </div>

          <div className="hero-buttons">
            <button
              type="button"
              className="btn-primary"
              onClick={openSubjectsPage}
            >
              تصفح مواد {selectedGrade}
            </button>
            <Link to="/subscription" className="btn-secondary">
              اكتشف الباقات
            </Link>
          </div>
        </div>
      </section>

      {/* =================== كيف تعمل المنصة =================== */}
      <section className="how-it-works-section">
        <h2 className="section-title">كيف تعمل منصة خطوة؟</h2>
        <p className="section-subtitle">
          3 خطوات بسيطة لبدء رحلتك التعليمية
        </p>

        <div className="steps-grid">
          <div className="step-card">
            <div className="step-number">1</div>
            <div className="step-icon">📝</div>
            <h3>سجّل حسابك</h3>
            <p>أنشئ حسابك مجانًا في ثوانٍ واختر مرحلتك الدراسية وصفك.</p>
          </div>

          <div className="step-connector">←</div>

          <div className="step-card">
            <div className="step-number">2</div>
            <div className="step-icon">📚</div>
            <h3>اختر مادتك</h3>
            <p>تصفح المواد المتاحة لصفك واختر اللي عايز تبدأ بيه.</p>
          </div>

          <div className="step-connector">←</div>

          <div className="step-card">
            <div className="step-number">3</div>
            <div className="step-icon">🚀</div>
            <h3>ابدأ التعلّم</h3>
            <p>شاهد الدروس، حمّل الملفات، واختبر مستواك بعد كل وحدة.</p>
          </div>
        </div>
      </section>

      {/* =================== إحصائيات =================== */}
      {statsItems.length > 0 && (
        <section className="stats-section">
          <div className="stats-container">
            {statsItems.map((item) => (
              <div className="stat-item" key={item.label}>
                <span className="stat-icon">{item.icon}</span>
                <span className="stat-number">{item.value}</span>
                <span className="stat-label">{item.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =================== المواد المتاحة =================== */}
      <section className="subjects-preview-section">
        <h2 className="section-title">المواد المتاحة الآن</h2>
        <p className="section-subtitle">
          المواد المناسبة لـ {selectedGrade}
        </p>

        <div className="subjects-grid">
          {availableSubjects.length > 0 ? (
            availableSubjects.map((subject) => {
              const unitCount = (subject.units || []).length;
              const lessonCount = (subject.units || []).reduce(
                (sum, u) => sum + (u.lessons || []).length,
                0
              );

              return (
                <article
                  className="subject-preview-card active-subject"
                  key={subject.id}
                >
                  <span className="badge-status available">
                    متاح الآن
                  </span>

                  {subject.access === "premium" && (
                    <span className="badge-premium">💎 Premium</span>
                  )}

                  <span className="sub-icon">{subject.icon}</span>

                  <h3>{subject.name}</h3>

                  <p>{subject.description}</p>

                  <div className="subject-meta">
                    <span>📂 {unitCount} وحدة</span>
                    <span>🎥 {lessonCount} درس</span>
                  </div>

                  <button
                    type="button"
                    className="btn-card-action"
                    onClick={() =>
                      navigate(`/subject/${subject.id}`)
                    }
                  >
                    ادرس المادة الآن
                  </button>
                </article>
              );
            })
          ) : (
            <div className="empty-state">
              <span className="empty-icon">📭</span>
              <h3>لا توجد مواد متاحة حاليًا</h3>
              <p>نعمل على إضافة محتوى جديد لـ {selectedGrade}. تابعنا!</p>
            </div>
          )}
        </div>
      </section>

      {/* =================== مواد قادمة =================== */}
      {comingSubjects.length > 0 && (
        <section className="subjects-preview-section coming-section">
          <h2 className="section-title">مواد قادمة قريبًا</h2>
          <p className="section-subtitle">
            نعمل على إضافة محتوى جديد وفقًا للمناهج المصرية.
          </p>

          <div className="subjects-grid">
            {comingSubjects.map((subject) => (
              <article
                className="subject-preview-card coming-soon"
                key={subject.id}
              >
                <span className="badge-status pending">قريبًا</span>

                <span className="sub-icon">{subject.icon}</span>

                <h3>{subject.name}</h3>

                <p>{subject.description}</p>

                <button
                  type="button"
                  className="btn-card-action disabled"
                  disabled
                >
                  قيد الإعداد
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* =================== لماذا خطوة =================== */}
      <section className="features-section">
        <h2 className="section-title">لماذا منصة خطوة؟</h2>
        <p className="section-subtitle">
          كل اللي محتاجه عشان تتفوق في مكان واحد
        </p>

        <div className="features-grid">
          <article className="feature-card">
            <span className="feature-icon">🎯</span>
            <h3>محتوى مطابق للمناهج</h3>
            <p>
              دروس مصممة وفقًا للمناهج المصرية الرسمية للمرحلتين الإعدادية والثانوية.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">📂</span>
            <h3>وحدات منظمة</h3>
            <p>
              كل مادة مقسمة لوحدات وفروع، والدروس مرتبة جواها عشان تتعلم بالتسلسل الصح.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">📊</span>
            <h3>متابعة التقدم</h3>
            <p>
              شاهد نسبة إنجازك في كل مادة وكل وحدة، واعرف مستواك في كل لحظة.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">📝</span>
            <h3>اختبارات تفاعلية</h3>
            <p>
              اختبر نفسك بعد كل درس بأسئلة متنوعة: اختيار من متعدد، إكمال، ومقالي.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">🏆</span>
            <h3>نظام تحفيزي</h3>
            <p>
              اجمع نقاط XP مع كل درس واختبار، وافتح إنجازات جديدة تميزك.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">📱</span>
            <h3>متاح على كل الأجهزة</h3>
            <p>
              ادخل من الموبايل أو التابلت أو الكمبيوتر — المنصة متوافقة مع الكل.
            </p>
          </article>
        </div>
      </section>

      {/* =================== آراء الطلاب =================== */}
      <section className="testimonials-section">
        <h2 className="section-title">ماذا يقول طلابنا؟</h2>
        <p className="section-subtitle">
          آراء حقيقية من طلاب يستخدمون منصة خطوة
        </p>

        <div className="testimonials-grid">
          <div className="testimonial-card">
            <div className="stars">⭐⭐⭐⭐⭐</div>
            <p>
              "المنصة ساعدتني أفهم الدروس بشكل منظم ومرتب.
              الاختبارات بعد كل درس خلتني أتأكد إني فاهم كويس."
            </p>
            <h4>أحمد محمد</h4>
            <span>طالب — الصف الأول الثانوي</span>
          </div>

          <div className="testimonial-card">
            <div className="stars">⭐⭐⭐⭐⭐</div>
            <p>
              "نظام النقاط والإنجازات خلاني عايز أكمل دروس أكتر.
              بقى عندي حماس للدراسة اللي مكنتش بحبها قبل كده."
            </p>
            <h4>سارة عبدالله</h4>
            <span>طالبة — الصف الثالث الإعدادي</span>
          </div>

          <div className="testimonial-card">
            <div className="stars">⭐⭐⭐⭐⭐</div>
            <p>
              "ملفات PDF والفيديوهات المنظمة وفرت عليا وقت كبير
              في المراجعة قبل الامتحانات. أنصح أي حد يجربها."
            </p>
            <h4>محمد خالد</h4>
            <span>طالب — الصف الثاني الثانوي</span>
          </div>
        </div>
      </section>

      {/* =================== CTA الاشتراك =================== */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>جاهز تبدأ رحلتك مع خطوة؟</h2>
          <p>
            اشترك دلوقتي واحصل على وصول كامل لكل المواد والاختبارات.
            ابدأ مجانًا وطوّر اشتراكك لما تكون جاهز.
          </p>
          <div className="cta-buttons">
            <Link to="/register" className="btn-cta-primary">
              سجّل مجانًا الآن
            </Link>
            <Link to="/subscription" className="btn-cta-secondary">
              اكتشف الباقات
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Home;
