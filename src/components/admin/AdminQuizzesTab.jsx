import { useMemo, useState } from "react";
import { saveQuizAnswers, fetchQuizAnswers } from "../../utils/quizAnswersRepository";
import { saveQuizQuestions } from "../../utils/quizQuestionsRepository";
import { useToast } from "../../contexts/useToast.js";
import { generateId } from "../../utils/idGenerator.js";
import "../../styles/AdminQuizzesTab.css";

const stageLabels = { prep: "الإعدادية", secondary: "الثانوية" };

export default function AdminQuizzesTab({ subjects, onSubjectsChange }) {
  const showToast = useToast();
  const [quizSubjectId, setQuizSubjectId] = useState("");
  const [quizStage, setQuizStage] = useState("");
  const [quizGrade, setQuizGrade] = useState("");
  const [quizLessonId, setQuizLessonId] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [bulkQuestionsText, setBulkQuestionsText] = useState("");

  /* filtered subject list based on stage & grade */
  const filteredSubjects = useMemo(() => {
    return subjects.filter((s) => {
      if (quizStage && !(s.stages || []).includes(quizStage)) return false;
      if (quizGrade && !(s.grades || []).includes(quizGrade)) return false;
      return true;
    });
  }, [subjects, quizStage, quizGrade]);

  /* available stages from all subjects */
  const availableStages = useMemo(() => {
    const set = new Set();
    subjects.forEach((s) => (s.stages || []).forEach((st) => set.add(st)));
    return [...set];
  }, [subjects]);

  /* available grades filtered by selected stage */
  const availableGrades = useMemo(() => {
    const set = new Set();
    subjects.forEach((s) => {
      if (quizStage && !(s.stages || []).includes(quizStage)) return;
      (s.grades || []).forEach((g) => set.add(g));
    });
    return [...set];
  }, [subjects, quizStage]);

  const selectedSubjectForQuiz = useMemo(
    () => subjects.find((s) => String(s.id) === String(quizSubjectId)),
    [subjects, quizSubjectId]
  );

  const quizLessons = useMemo(() => {
    if (!selectedSubjectForQuiz) return [];
    const lessons = [];
    (selectedSubjectForQuiz.units || []).forEach((unit) => {
      (unit.lessons || []).forEach((lesson) => {
        lessons.push({ ...lesson, unitName: unit.name, unitId: unit.id });
      });
    });
    return lessons;
  }, [selectedSubjectForQuiz]);

  function handleOptionChange(index, value) {
    setOptions((prev) => prev.map((opt, i) => (i === index ? value : opt)));
  }

  async function addQuestionsToLesson(newQuestions) {
    // ابنِ النسخة المحدثة من subjects محلياً أولاً (بدل قراءتها عبر setState بلا return،
    // وهو ما كان يمسح الحالة كلها إلى undefined ويسبب كراش في باقي التابات)
    const updatedSubjects = subjects.map((s) => {
      if (String(s.id) !== String(quizSubjectId)) return s;
      return {
        ...s,
        units: (s.units || []).map((u) => ({
          ...u,
          lessons: (u.lessons || []).map((l) => {
            if (String(l.id) !== String(quizLessonId)) return l;
            const updatedQuiz = [...(l.quiz || []), ...newQuestions];
            return { ...l, quiz: updatedQuiz };
          }),
        })),
      };
    });

    // تحديث واحد فقط للحالة، بالقيمة الجاهزة مباشرة
    onSubjectsChange(updatedSubjects);

    // اجمع كل أسئلة الدرس الحالية من نفس النسخة المحدثة محلياً
    const allQuestions = [];
    const subject = updatedSubjects.find((s) => String(s.id) === String(quizSubjectId));
    if (subject) {
      (subject.units || []).forEach((u) => {
        (u.lessons || []).forEach((l) => {
          if (String(l.id) === String(quizLessonId)) {
            allQuestions.push(...(l.quiz || []));
          }
        });
      });
    }

    // subjects مخزنة بدون إجابات — نعيد دمج الإجابات المحفوظة من quizAnswers
    const existing = await fetchQuizAnswers(quizSubjectId, quizLessonId);
    const existingById = new Map(existing.map((q) => [String(q.id), q]));
    const merged = allQuestions.map((q) => {
      const old = existingById.get(String(q.id));
      return {
        ...q,
        correct: q.correct !== undefined ? q.correct : old?.correct,
        correctAnswers: q.correctAnswers || old?.correctAnswers || null,
        modelAnswer: q.modelAnswer || old?.modelAnswer || null,
      };
    });

    // أسئلة العرض (بدون إجابات) في collection عام للطلاب
    const questionsSaved = await saveQuizQuestions(quizSubjectId, quizLessonId, {
      questions: merged,
    });
    // الإجابات الصحيحة في collection محمي للتصحيح الخادمي
    const answersSaved = await saveQuizAnswers(quizSubjectId, quizLessonId, merged);

    if (questionsSaved && answersSaved) {
      showToast("تم حفظ أسئلة الاختبار.", "success");
    } else {
      showToast("تعذر حفظ الأسئلة. حاول مرة أخرى.", "error");
    }
  }

  function resetCascade() {
    setQuizSubjectId("");
    setQuizLessonId("");
  }

  function handleAddQuestion(event) {
    event.preventDefault();
    const validOptions = options.every((o) => o.trim());
    if (!quizSubjectId || !quizLessonId || !questionText.trim() || !validOptions || correctAnswer === "") {
      showToast("أكمل جميع بيانات السؤال أولًا.", "error");
      return;
    }
    const newQuestion = {
      id: generateId(),
      question: questionText.trim(),
      options: options.map((o) => o.trim()),
      correct: Number(correctAnswer),
    };
    addQuestionsToLesson([newQuestion]);
    setQuestionText("");
    setOptions(["", "", "", ""]);
    setCorrectAnswer("");
    showToast("تمت إضافة السؤال.", "success");
  }

  function handleAddBulkQuestions(event) {
    event.preventDefault();
    if (!quizSubjectId || !quizLessonId) {
      showToast("اختر المادة والدرس أولًا.", "error");
      return;
    }
    const blocks = bulkQuestionsText.split(/\n\s*\n/).map((b) => b.trim()).filter((b) => b.length > 0);
    if (blocks.length === 0) {
      showToast("الصق الأسئلة أولًا.", "error");
      return;
    }
    const newQuestions = [];
    const errors = [];
    blocks.forEach((block, blockIndex) => {
      const lines = block.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
      if (lines.length === 0) return;
      const firstLine = lines[0];
      if (firstLine.includes("إكمال")) {
        const qText = lines[1];
        const ansLine = lines.find((l) => l.startsWith("الإجابة"));
        if (!qText || !ansLine) { errors.push(`إكمال #${blockIndex + 1}: ناقص`); return; }
        const answers = ansLine.replace(/^الإجابة\s*:?\s*/, "").split("/").map((a) => a.trim()).filter(Boolean);
        if (answers.length === 0) { errors.push(`إكمال #${blockIndex + 1}: بلا إجابة`); return; }
        newQuestions.push({ id: generateId(), type: "fill", question: qText, correctAnswers: answers });
        return;
      }
      if (firstLine.includes("مقالي")) {
        const qText = lines[1];
        if (!qText) { errors.push(`مقالي #${blockIndex + 1}: ناقص`); return; }
        const modelLine = lines.find((l) => l.startsWith("الإجابة النموذجية"));
        newQuestions.push({ id: generateId(), type: "essay", question: qText, modelAnswer: modelLine ? modelLine.replace(/^الإجابة النموذجية\s*:?\s*/, "") : "" });
        return;
      }
      // يقبل ترقيم بالحروف العربية (أ) ب) ج) د)) أو بالأرقام (1) 2) 3) 4))
      const optPattern = /^\(?([أإآابجدهـ]|\d+)\)?\s*[-).:]?\s*/;
      let qText = "";
      const parsed = [];
      lines.forEach((line, lineIndex) => {
        if (/^السؤال\s*:?\s*/.test(line)) {
          qText = line.replace(/^السؤال\s*:?\s*/, "").trim();
          return;
        }
        if (optPattern.test(line)) {
          // أول سطر مرقّم في الكتلة ولسه معندناش نص سؤال ولا "السؤال:" ← يعتبر هو نص السؤال
          if (!qText && lineIndex === 0 && /^\d/.test(line)) {
            qText = line.replace(optPattern, "").trim();
            return;
          }
          const isCorrect = line.includes("✅") || /\(صح\)/.test(line);
          parsed.push({ text: line.replace(optPattern, "").replace(/✅/g, "").replace(/\(صح\)/g, "").trim(), isCorrect });
          return;
        }
        if (!qText) qText = line;
      });
      if (!qText) { errors.push(`# ${blockIndex + 1}: بلا سؤال`); return; }
      if (parsed.length < 2) { errors.push(`# ${blockIndex + 1}: اختيارات ناقصة (الصيغة: أ) اختيار مع علامة مثل ) أو . أو - أو :)`); return; }
      const correctIdx = parsed.findIndex((o) => o.isCorrect);
      if (correctIdx === -1 || parsed.filter((o) => o.isCorrect).length !== 1) { errors.push(`# ${blockIndex + 1}: حدد إجابة صحيحة واحدة ✅`); return; }
      newQuestions.push({ id: generateId(), type: "mcq", question: qText, options: parsed.map((o) => o.text), correct: correctIdx });
    });
    if (newQuestions.length > 0) {
      addQuestionsToLesson(newQuestions);
      setBulkQuestionsText("");
    }
    if (errors.length > 0) {
      showToast(`أُضيف ${newQuestions.length} سؤال. مشاكل: ${errors.join(" | ")}`, "error");
    } else {
      showToast(`أُضيف ${newQuestions.length} سؤال بنجاح.`, "success");
    }
  }

  return (
    <>
      <h1>إضافة أسئلة الاختبار</h1>

      <form className="admin-form" onSubmit={handleAddBulkQuestions}>
        <h3>إضافة أسئلة بالجملة</h3>
        <p className="quiz-bulk-instructions">
          اختيارات: السؤال والاختيارات بـ أ ب ج د (مع ✅ جنب الصح).<br />
          يقبل كل الصيغ: "أ) ..." أو "أ - ..." أو "أ. ..." أو "أ: ..." أو "1) ..."<br />
          إكمال: "إكمال" في أول سطر، بعده "الإجابة: ...".<br />
          مقالي: "مقالي" في أول سطر.
        </p>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="quiz-bulk-stage">المرحلة</label>
            <select id="quiz-bulk-stage" value={quizStage} onChange={(e) => { setQuizStage(e.target.value); setQuizGrade(""); resetCascade(); }}>
              <option value="">-- الكل --</option>
              {availableStages.map((st) => (
                <option key={st} value={st}>{stageLabels[st] || st}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="quiz-bulk-grade">الصف</label>
            <select id="quiz-bulk-grade" value={quizGrade} onChange={(e) => { setQuizGrade(e.target.value); resetCascade(); }} disabled={!quizStage}>
              <option value="">-- الكل --</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="quiz-bulk-subject">المادة</label>
            <select id="quiz-bulk-subject" value={quizSubjectId} onChange={(e) => { setQuizSubjectId(e.target.value); setQuizLessonId(""); }} disabled={filteredSubjects.length === 0}>
              <option value="">-- اختر --</option>
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.icon} {s.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="quiz-bulk-lesson">الدرس</label>
            <select id="quiz-bulk-lesson" value={quizLessonId} onChange={(e) => setQuizLessonId(e.target.value)} disabled={!quizSubjectId}>
              <option value="">-- اختر --</option>
              {quizLessons.map((l) => <option key={l.id} value={l.id}>[{l.unitName}] {l.title}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="quiz-bulk-text">الأسئلة</label>
          <textarea id="quiz-bulk-text" value={bulkQuestionsText} onChange={(e) => setBulkQuestionsText(e.target.value)} placeholder={"ما عاصمة مصر؟\nأ) القاهرة ✅\nب) الإسكندرية\nج) أسوان\nد) الأقصر"} rows="12" />
        </div>
        <div className="form-group">
          <label htmlFor="quiz-bulk-text">الأسئلة</label>
          <textarea id="quiz-bulk-text" className="quiz-bulk-textarea" value={bulkQuestionsText} onChange={(e) => setBulkQuestionsText(e.target.value)} placeholder={"ما عاصمة مصر؟\nأ) القاهرة ✅\nب) الإسكندرية\nج) أسوان\nد) الأقصر"} rows="12" />
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة كل الأسئلة</button>
      </form>

      <h3 className="quiz-section-title">أو سؤال واحد</h3>
      <form className="admin-form" onSubmit={handleAddQuestion}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="quiz-stage">المرحلة</label>
            <select id="quiz-stage" value={quizStage} onChange={(e) => { setQuizStage(e.target.value); setQuizGrade(""); resetCascade(); }} required>
              <option value="">-- اختر --</option>
              {availableStages.map((st) => (
                <option key={st} value={st}>{stageLabels[st] || st}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="quiz-grade">الصف</label>
            <select id="quiz-grade" value={quizGrade} onChange={(e) => { setQuizGrade(e.target.value); resetCascade(); }} disabled={!quizStage} required>
              <option value="">-- اختر --</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="quiz-subject">المادة</label>
            <select id="quiz-subject" value={quizSubjectId} onChange={(e) => { setQuizSubjectId(e.target.value); setQuizLessonId(""); }} disabled={filteredSubjects.length === 0} required>
              <option value="">-- اختر --</option>
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.icon} {s.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="quiz-lesson">الدرس</label>
            <select id="quiz-lesson" value={quizLessonId} onChange={(e) => setQuizLessonId(e.target.value)} disabled={!quizSubjectId} required>
              <option value="">-- اختر --</option>
              {quizLessons.map((l) => <option key={l.id} value={l.id}>[{l.unitName}] {l.title}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="quiz-question-text">نص السؤال</label>
          <input type="text" id="quiz-question-text" value={questionText} onChange={(e) => setQuestionText(e.target.value)} placeholder="السؤال هنا" required />
        </div>
        {options.map((opt, i) => (
          <div className="form-group" key={i}>
            <label htmlFor={`answer-${i}`}>الاختيار {i + 1}</label>
            <input type="text" id={`answer-${i}`} value={opt} onChange={(e) => handleOptionChange(i, e.target.value)} required />
          </div>
        ))}
        <div className="form-group">
          <label htmlFor="quiz-correct-answer">الإجابة الصحيحة</label>
          <select id="quiz-correct-answer" value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} required>
            <option value="">-- اختر --</option>
            <option value="0">الأول</option><option value="1">الثاني</option><option value="2">الثالث</option><option value="3">الرابع</option>
          </select>
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة السؤال</button>
      </form>
    </>
  );
}
