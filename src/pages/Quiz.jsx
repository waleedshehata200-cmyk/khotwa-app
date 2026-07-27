import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import subjectsData from "../data/subjectsData";
import quizzesData from "../data/quizzesData";
import { fetchPlatformSubjects } from "../utils/storage";
import { completeQuiz, getStudent } from "../services/studentService";
import { isSubscriptionActive, canAccessSubject } from "../utils/studentRepository";
import "../styles/Quiz.css";

function normalizeAnswer(text) {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

function Quiz() {
  const { subjectId, lessonId } = useParams();
  const navigate = useNavigate();

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [textAnswer, setTextAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [result, setResult] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [subjects, setSubjects] = useState(subjectsData);
  const [student, setStudent] = useState(null);

  useEffect(() => {
    fetchPlatformSubjects(subjectsData).then(setSubjects);
  }, []);

  useEffect(() => {
    getStudent()
      .then(setStudent)
      .catch((error) => {
        console.error("تعذر تحميل بيانات الطالب:", error);
      });
  }, []);

  const subject = useMemo(() => {
    return subjects.find(
      (item) => String(item.id) === String(subjectId)
    );
  }, [subjects, subjectId]);

  const lesson = useMemo(() => {
    if (!subject) return null;
    for (const unit of subject.units || []) {
      const found = (unit.lessons || []).find(
        (item) => String(item.id) === String(lessonId)
      );
      if (found) return found;
    }
    return null;
  }, [subject, lessonId]);

  // الأسئلة من subjects (مع الإجابات للتصحيح التلقائي)
  const questions = useMemo(() => {
    if (Array.isArray(lesson?.quiz) && lesson.quiz.length > 0) {
      return lesson.quiz;
    }
    return quizzesData[subjectId]?.[lessonId] || [];
  }, [lesson, subjectId, lessonId]);

  useEffect(() => {
    setCurrentQuestion(0);
    setSelectedOption(null);
    setTextAnswer("");
    setScore(0);
    setResult(null);
  }, [subjectId, lessonId]);

  if (!subject || !lesson) {
    return (
      <h2
        style={{
          textAlign: "center",
          padding: "50px",
        }}
      >
        الدرس أو المادة غير موجودة.
      </h2>
    );
  }

  const isPremiumLocked = !canAccessSubject(student, subject);

  if (isPremiumLocked) {
    return (
      <main
        className="page"
        dir="rtl"
        style={{
          maxWidth: "700px",
          margin: "40px auto",
          textAlign: "center",
          padding: "30px",
        }}
      >
        <h1>🔒 هذا الاختبار يتطلب اشتراكًا</h1>
        <p>اشترك في الباقة المناسبة للوصول إلى كل الاختبارات والمحتوى.</p>

        <button
          type="button"
          onClick={() => navigate("/subscription")}
          style={{
            padding: "12px 20px",
            border: "none",
            borderRadius: "8px",
            background: "#2563eb",
            color: "#fff",
            cursor: "pointer",
            marginTop: "12px",
          }}
        >
          تصفح الباقات
        </button>

        <button
          type="button"
          onClick={() => navigate(`/subject/${subjectId}`)}
          style={{
            padding: "12px 20px",
            border: "none",
            borderRadius: "8px",
            background: "#f1f5f9",
            color: "#334155",
            cursor: "pointer",
            marginTop: "8px",
            display: "block",
            marginLeft: "auto",
            marginRight: "auto",
          }}
        >
          العودة إلى المادة
        </button>
      </main>
    );
  }

  if (questions.length === 0) {
    return (
      <main
        className="page"
        dir="rtl"
        style={{
          maxWidth: "700px",
          margin: "40px auto",
          textAlign: "center",
          padding: "30px",
        }}
      >
        <h1>اختبار {lesson.title}</h1>
        <p>اختبار هذا الدرس قيد الإعداد.</p>

        <button
          type="button"
          onClick={() => navigate(`/subject/${subjectId}`)}
          style={{
            padding: "12px 20px",
            border: "none",
            borderRadius: "8px",
            background: "#2563eb",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          العودة إلى المادة
        </button>
      </main>
    );
  }

  const question = questions[currentQuestion];
  const questionType = question.type || "mcq";

  async function handleNextQuestion() {
    if (questionType === "fill" && !textAnswer.trim()) {
      alert("اكتب إجابتك قبل الانتقال للسؤال التالي.");
      return;
    }

    if (questionType === "mcq" && selectedOption === null) {
      alert("اختر إجابة قبل الانتقال للسؤال التالي.");
      return;
    }

    let updatedScore = score;

    if (questionType === "fill") {
      const isCorrect = (question.correctAnswers || []).some(
        (answer) =>
          normalizeAnswer(answer) === normalizeAnswer(textAnswer)
      );

      if (isCorrect) {
        updatedScore += 1;
      }
    } else if (questionType === "mcq") {
      if (selectedOption === question.correct) {
        updatedScore += 1;
      }
    }

    const isLastQuestion =
      currentQuestion === questions.length - 1;

    if (!isLastQuestion) {
      setScore(updatedScore);
      setCurrentQuestion((value) => value + 1);
      setSelectedOption(null);
      setTextAnswer("");
      return;
    }

    setScore(updatedScore);
    setIsSaving(true);

    const scorableCount = questions.filter(
      (item) => (item.type || "mcq") !== "essay"
    ).length;

    try {
      const savedResult = await completeQuiz(
        `${subjectId}:${lessonId}`,
        updatedScore,
        scorableCount
      );

      setResult({
        ...savedResult,
        percentage: scorableCount
          ? Math.round((updatedScore / scorableCount) * 100)
          : 100,
      });
    } catch (error) {
      console.error("تعذر حفظ نتيجة الاختبار:", error);
      alert("تعذر حفظ نتيجة الاختبار. حاول مرة أخرى.");
    } finally {
      setIsSaving(false);
    }
  }

  if (result) {
    return (
      <main
        className="page"
        dir="rtl"
        style={{
          maxWidth: "700px",
          margin: "40px auto",
          textAlign: "center",
          padding: "30px",
          background: "#fff",
          borderRadius: "15px",
          boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
        }}
      >
        <h1 style={{ color: "#16a34a" }}>
          انتهى الاختبار
        </h1>

        <p style={{ fontSize: "20px" }}>
          درجتك: {score} من{" "}
          {
            questions.filter(
              (item) => (item.type || "mcq") !== "essay"
            ).length
          }
        </p>

        <p style={{ fontSize: "18px" }}>
          النسبة: {result.percentage}%
        </p>

        {result.alreadyCompleted ? (
          <p style={{ color: "#64748b" }}>
            هذا الاختبار مُسجّل سابقًا، لذلك لم تُضف نقاط جديدة.
          </p>
        ) : (
          <p style={{ color: "#2563eb", fontWeight: "bold" }}>
            تم حفظ نتيجتك وحصلت على {result.xpEarned} XP.
          </p>
        )}

        {result.leveledUp && (
          <p style={{ color: "#f59e0b", fontWeight: "bold" }}>
            مبروك، ارتقيت إلى مستوى جديد!
          </p>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginTop: "25px",
          }}
        >
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            style={{
              padding: "12px 20px",
              border: "none",
              borderRadius: "8px",
              background: "#16a34a",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            الذهاب إلى لوحة الطالب
          </button>

          <button
            type="button"
            onClick={() => navigate(`/subject/${subjectId}`)}
            style={{
              padding: "12px 20px",
              border: "none",
              borderRadius: "8px",
              background: "#64748b",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            العودة إلى المادة
          </button>
        </div>
      </main>
    );
  }

  return (
    <main
      className="page"
      dir="rtl"
      style={{
        padding: "30px",
        maxWidth: "700px",
        margin: "40px auto",
        background: "#fff",
        borderRadius: "15px",
        boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
      }}
    >
      <p style={{ color: "#2563eb", fontWeight: "bold" }}>
        {subject.name} — اختبار {lesson.title}
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "20px",
          color: "#64748b",
        }}
      >
        <span>
          السؤال {currentQuestion + 1} من {questions.length}
        </span>

        <span>الدرجة الحالية: {score}</span>
      </div>

      <h1
        style={{
          fontSize: "22px",
          lineHeight: "1.8",
          marginBottom: "25px",
        }}
      >
        {question.question}
      </h1>

      {questionType === "essay" && (
        <div style={{ marginBottom: "25px" }}>
          <textarea
            value={textAnswer}
            onChange={(event) =>
              setTextAnswer(event.target.value)
            }
            rows="6"
            placeholder="اكتب إجابتك هنا..."
            style={{
              width: "100%",
              padding: "15px",
              borderRadius: "10px",
              border: "1px solid #d1d5db",
              fontSize: "16px",
              boxSizing: "border-box",
            }}
          />
          <p
            style={{
              color: "#64748b",
              fontSize: "13px",
              marginTop: "8px",
            }}
          >
            هذا سؤال مقالي ولا يُحتسب ضمن الدرجة — فرصة للتفكير
            والتعبير بحرية.
          </p>
        </div>
      )}

      {questionType === "fill" && (
        <input
          type="text"
          value={textAnswer}
          onChange={(event) => setTextAnswer(event.target.value)}
          placeholder="اكتب إجابتك هنا"
          style={{
            width: "100%",
            padding: "15px",
            borderRadius: "10px",
            border: "1px solid #d1d5db",
            fontSize: "16px",
            marginBottom: "25px",
            boxSizing: "border-box",
          }}
        />
      )}

      {questionType === "mcq" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            marginBottom: "25px",
          }}
        >
          {question.options.map((option, index) => (
            <button
              type="button"
              key={option}
              onClick={() => setSelectedOption(index)}
              style={{
                padding: "15px",
                textAlign: "right",
                borderRadius: "10px",
                border:
                  selectedOption === index
                    ? "2px solid #2563eb"
                    : "1px solid #d1d5db",
                background:
                  selectedOption === index
                    ? "#eff6ff"
                    : "#f8fafc",
                color: "#1e293b",
                fontSize: "16px",
                cursor: "pointer",
              }}
            >
              {option}
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={handleNextQuestion}
        disabled={isSaving}
        style={{
          width: "100%",
          padding: "14px",
          border: "none",
          borderRadius: "10px",
          background: isSaving ? "#94a3b8" : "#2563eb",
          color: "#fff",
          fontSize: "16px",
          fontWeight: "bold",
          cursor: isSaving ? "default" : "pointer",
        }}
      >
        {isSaving
          ? "جارٍ حفظ النتيجة..."
          : currentQuestion === questions.length - 1
          ? "إنهاء الاختبار"
          : "السؤال التالي"}
      </button>
    </main>
  );
}

export default Quiz;
