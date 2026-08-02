import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import subjectsData from "../data/subjectsData";
import { fetchPlatformSubjects } from "../utils/storage";
import { fetchQuizQuestions } from "../utils/quizQuestionsRepository";
import { gradeQuizServer } from "../utils/quizGrading";
import { completeQuiz, getStudent } from "../services/studentService";
import { canAccessSubject } from "../utils/studentRepository";
import { useToast } from "../contexts/useToast.js";
import "../styles/Quiz.css";

function Quiz() {
  const { subjectId, lessonId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [textAnswer, setTextAnswer] = useState("");
  const [result, setResult] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [subjects, setSubjects] = useState(subjectsData);
  const [student, setStudent] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(30);
  const timerRef = useRef(null);
  const answersRef = useRef([]);
  const gradedScoreRef = useRef(0);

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

  useEffect(() => {
    setCurrentQuestion(0);
    setSelectedOption(null);
    setTextAnswer("");
    setResult(null);
    answersRef.current = [];
    gradedScoreRef.current = 0;
    setQuestionsLoading(true);
    // الأسئلة تُجلب من collection محمي (بدون إجابات) — التصحيح خادمي
    fetchQuizQuestions(subjectId, lessonId)
      .then((q) => {
        if (Array.isArray(q) && q.length > 0) {
          setQuestions(q);
        } else {
          setQuestions([]);
        }
      })
      .finally(() => setQuestionsLoading(false));
  }, [subjectId, lessonId]);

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

  // حساب الوقت المسموح لكل سؤال حسب نوعه
  const getTimeForQuestion = useCallback((q) => {
    if (!q) return 30;
    const type = q.type || "mcq";
    if (type === "essay") return 120;
    if (type === "fill") return 60;
    return 30; // mcq
  }, []);

  const question = questions[currentQuestion];
  const questionType = question?.type || "mcq";

  // إعادة ضبط المؤقت عند تغيير السؤال
  useEffect(() => {
    if (!question || result) return;
    setTimeLeft(getTimeForQuestion(question));
  }, [currentQuestion, question, result, getTimeForQuestion]);

  // العداد التنازلي
  useEffect(() => {
    if (!question || result || isSaving) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [currentQuestion, question, result, isSaving]);

  // عند انتهاء الوقت: انتقال تلقائي للسؤال التالي
  useEffect(() => {
    if (timeLeft === 0 && !result && !isSaving && question) {
      handleTimeUp();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, result, isSaving]);

  // تسجيل إجابة السؤال الحالي
  function recordCurrentAnswer() {
    if (!question) return;
    const qid = String(question.id);
    const type = question.type || "mcq";
    const existing = answersRef.current.find((a) => String(a.questionId) === qid);
    const entry = {
      questionId: qid,
      type,
      choice: type === "mcq" ? selectedOption : undefined,
      text: type === "fill" ? textAnswer : undefined,
    };
    if (existing) {
      answersRef.current = answersRef.current.map((a) =>
        String(a.questionId) === qid ? entry : a
      );
    } else {
      answersRef.current = [...answersRef.current, entry];
    }
  }

  async function saveGradedResult(score) {
    setIsSaving(true);
    const scorableCount = questions.filter(
      (item) => (item.type || "mcq") !== "essay"
    ).length;
    try {
      const savedResult = await completeQuiz(
        `${subjectId}:${lessonId}`,
        score,
        scorableCount
      );
      setResult({
        ...savedResult,
        score,
        percentage: scorableCount
          ? Math.round((score / scorableCount) * 100)
          : 100,
      });
    } catch (error) {
      console.error("تعذر حفظ نتيجة الاختبار:", error);
      showToast("تعذر حفظ نتيجة الاختبار. حاول مرة أخرى.", "error");
    } finally {
      setIsSaving(false);
    }
  }

  // تصحيح خادمي عبر Cloud Function — لا إجابات تصل للعميل أبداً
  async function gradeAndFinish() {
    try {
      const grading = await gradeQuizServer({
        lessonId,
        subjectId,
        answers: answersRef.current,
      });
      gradedScoreRef.current = grading.score;
    } catch (error) {
      console.error("تعذر التصحيح الخادمي:", error);
      showToast("تعذر تصحيح الاختبار الآن. حاول مرة أخرى.", "error");
      return;
    }
    await saveGradedResult(gradedScoreRef.current);
  }

  async function handleTimeUp() {
    clearInterval(timerRef.current);
    recordCurrentAnswer();

    const isLastQuestion = currentQuestion === questions.length - 1;

    if (isLastQuestion) {
      await gradeAndFinish();
    } else {
      // انتقال للسؤال التالي
      setCurrentQuestion((v) => v + 1);
      setSelectedOption(null);
      setTextAnswer("");
    }
  }

  if (questionsLoading) {
    return (
      <h2
        style={{
          textAlign: "center",
          padding: "50px",
        }}
      >
        جارٍ تحميل الاختبار...
      </h2>
    );
  }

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

  async function handleNextQuestion() {
    clearInterval(timerRef.current);
    recordCurrentAnswer();

    if (questionType === "fill" && !textAnswer.trim()) {
      showToast("اكتب إجابتك قبل الانتقال للسؤال التالي.", "info");
      return;
    }

    if (questionType === "mcq" && selectedOption === null) {
      showToast("اختر إجابة قبل الانتقال للسؤال التالي.", "info");
      return;
    }

    const isLastQuestion =
      currentQuestion === questions.length - 1;

    if (!isLastQuestion) {
      setCurrentQuestion((value) => value + 1);
      setSelectedOption(null);
      setTextAnswer("");
      return;
    }

    await gradeAndFinish();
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
          درجتك: {result.score} من{" "}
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
          alignItems: "center",
          marginBottom: "20px",
          color: "#64748b",
        }}
      >
        <span>
          السؤال {currentQuestion + 1} من {questions.length}
        </span>

        <span
          style={{
            fontWeight: "bold",
            fontSize: "18px",
            color: timeLeft <= 5 ? "#ef4444" : timeLeft <= 10 ? "#f59e0b" : "#2563eb",
            transition: "color 0.3s",
            minWidth: "50px",
            textAlign: "center",
          }}
        >
          ⏱️ {timeLeft}ث
        </span>

        <span>الدرجة: {result?.score ?? gradedScoreRef.current}</span>
      </div>

      {/* شريط الوقت */}
      <div
        style={{
          width: "100%",
          height: "6px",
          background: "#e2e8f0",
          borderRadius: "3px",
          marginBottom: "20px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${(timeLeft / getTimeForQuestion(question)) * 100}%`,
            height: "100%",
            background: timeLeft <= 5 ? "#ef4444" : timeLeft <= 10 ? "#f59e0b" : "#2563eb",
            borderRadius: "3px",
            transition: "width 1s linear, background 0.3s",
          }}
        />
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
          <label htmlFor="quiz-essay-answer" style={{ display: "block", marginBottom: "6px", fontWeight: "bold", color: "#1e293b" }}>
            إجابتك
          </label>
          <textarea
            id="quiz-essay-answer"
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
          aria-label="اكتب إجابتك هنا"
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
          role="radiogroup"
          aria-label="اختر الإجابة الصحيحة"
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
              role="radio"
              aria-checked={selectedOption === index}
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
