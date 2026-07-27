import { useMemo, useState } from "react";
import { saveQuizAnswers } from "../../utils/quizAnswersRepository";

const stageLabels = { prep: "الإعدادية", secondary: "الثانوية" };

export default function AdminQuizzesTab({ subjects, onSubjectsChange }) {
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

  function addQuestionsToLesson(newQuestions) {
    // احفظ الأسئلة كاملة (مع الإجابات) في subjects
    onSubjectsChange((curr) =>
      curr.map((s) => {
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
      })
    );
    // احفظ كمان في collection المحمي (لـ Cloud Functions بعدين)
    const allQuestions = [];
    onSubjectsChange((curr) => {
      const subject = curr.find((s) => String(s.id) === String(quizSubjectId));
      if (subject) {
        (subject.units || []).forEach((u) => {
          (u.lessons || []).forEach((l) => {
            if (String(l.id) === String(quizLessonId)) {
              allQuestions.push(...(l.quiz || []));
            }
          });
        });
      }
    });
    saveQuizAnswers(quizLessonId, allQuestions);
  }

  function resetCascade() {
    setQuizSubjectId("");
    setQuizLessonId("");
  }

  function handleAddQuestion(event) {
    event.preventDefault();
    const validOptions = options.every((o) => o.trim());
    if (!quizSubjectId || !quizLessonId || !questionText.trim() || !validOptions || correctAnswer === "") {
      alert("أكمل جميع بيانات السؤال أولًا.");
      return;
    }
    const newQuestion = {
      id: crypto.randomUUID(),
      question: questionText.trim(),
      options: options.map((o) => o.trim()),
      correct: Number(correctAnswer),
    };
    addQuestionsToLesson([newQuestion]);
    setQuestionText("");
    setOptions(["", "", "", ""]);
    setCorrectAnswer("");
    alert("تمت إضافة السؤال.");
  }

  function handleAddBulkQuestions(event) {
    event.preventDefault();
    if (!quizSubjectId || !quizLessonId) {
      alert("اختر المادة والدرس أولًا.");
      return;
    }
    const blocks = bulkQuestionsText.split(/\n\s*\n/).map((b) => b.trim()).filter((b) => b.length > 0);
    if (blocks.length === 0) {
      alert("الصق الأسئلة أولًا.");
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
        newQuestions.push({ id: crypto.randomUUID(), type: "fill", question: qText, correctAnswers: answers });
        return;
      }
      if (firstLine.includes("مقالي")) {
        const qText = lines[1];
        if (!qText) { errors.push(`مقالي #${blockIndex + 1}: ناقص`); return; }
        const modelLine = lines.find((l) => l.startsWith("الإجابة النموذجية"));
        newQuestions.push({ id: crypto.randomUUID(), type: "essay", question: qText, modelAnswer: modelLine ? modelLine.replace(/^الإجابة النموذجية\s*:?\s*/, "") : "" });
        return;
      }
      const optPattern = /^[أابجد][-).]\s*/;
      let qText = "";
      const parsed = [];
      lines.forEach((line) => {
        if (/^السؤال\b/.test(line)) return;
        if (optPattern.test(line)) {
          const isCorrect = line.includes("✅") || /\(صح\)/.test(line);
          parsed.push({ text: line.replace(optPattern, "").replace(/✅/g, "").replace(/\(صح\)/g, "").trim(), isCorrect });
          return;
        }
        if (!qText) qText = line;
      });
      if (!qText) { errors.push(`# ${blockIndex + 1}: بلا سؤال`); return; }
      if (parsed.length < 2) { errors.push(`# ${blockIndex + 1}: اختيارات ناقصة`); return; }
      const correctIdx = parsed.findIndex((o) => o.isCorrect);
      if (correctIdx === -1 || parsed.filter((o) => o.isCorrect).length !== 1) { errors.push(`# ${blockIndex + 1}: حدد إجابة صحيحة واحدة ✅`); return; }
      newQuestions.push({ id: crypto.randomUUID(), type: "mcq", question: qText, options: parsed.map((o) => o.text), correct: correctIdx });
    });
    if (newQuestions.length > 0) {
      addQuestionsToLesson(newQuestions);
      setBulkQuestionsText("");
    }
    alert(errors.length > 0 ? `أُضيف ${newQuestions.length} سؤال.\nمشاكل:\n${errors.join("\n")}` : `أُضيف ${newQuestions.length} سؤال بنجاح.`);
  }

  return (
    <>
      <h1>إضافة أسئلة الاختبار</h1>

      <form className="admin-form" onSubmit={handleAddBulkQuestions} style={{ marginBottom: "30px" }}>
        <h3>إضافة أسئلة بالجملة</h3>
        <p style={{ color: "#64748b", fontSize: "14px", lineHeight: "1.8" }}>
          اختيارات: السؤال والاختيارات بـ أ ب ج د مع ✅ جنب الصح.<br />
          إكمال: "إكمال" في أول سطر، بعده "الإجابة: ...".<br />
          مقالي: "مقالي" في أول سطر.
        </p>
        <div className="form-row">
          <div className="form-group">
            <label>المرحلة</label>
            <select value={quizStage} onChange={(e) => { setQuizStage(e.target.value); setQuizGrade(""); resetCascade(); }}>
              <option value="">-- الكل --</option>
              {availableStages.map((st) => (
                <option key={st} value={st}>{stageLabels[st] || st}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>الصف</label>
            <select value={quizGrade} onChange={(e) => { setQuizGrade(e.target.value); resetCascade(); }} disabled={!quizStage}>
              <option value="">-- الكل --</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>المادة</label>
            <select value={quizSubjectId} onChange={(e) => { setQuizSubjectId(e.target.value); setQuizLessonId(""); }} disabled={filteredSubjects.length === 0}>
              <option value="">-- اختر --</option>
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.icon} {s.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>الدرس</label>
            <select value={quizLessonId} onChange={(e) => setQuizLessonId(e.target.value)} disabled={!quizSubjectId}>
              <option value="">-- اختر --</option>
              {quizLessons.map((l) => <option key={l.id} value={l.id}>[{l.unitName}] {l.title}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>الأسئلة</label>
          <textarea value={bulkQuestionsText} onChange={(e) => setBulkQuestionsText(e.target.value)} placeholder={"ما عاصمة مصر؟\nأ) القاهرة ✅\nب) الإسكندرية\nج) أسوان\nد) الأقصر"} rows="12" />
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة كل الأسئلة</button>
      </form>

      <h3 style={{ marginTop: "10px" }}>أو سؤال واحد</h3>
      <form className="admin-form" onSubmit={handleAddQuestion}>
        <div className="form-row">
          <div className="form-group">
            <label>المرحلة</label>
            <select value={quizStage} onChange={(e) => { setQuizStage(e.target.value); setQuizGrade(""); resetCascade(); }} required>
              <option value="">-- اختر --</option>
              {availableStages.map((st) => (
                <option key={st} value={st}>{stageLabels[st] || st}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>الصف</label>
            <select value={quizGrade} onChange={(e) => { setQuizGrade(e.target.value); resetCascade(); }} disabled={!quizStage} required>
              <option value="">-- اختر --</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>المادة</label>
            <select value={quizSubjectId} onChange={(e) => { setQuizSubjectId(e.target.value); setQuizLessonId(""); }} disabled={filteredSubjects.length === 0} required>
              <option value="">-- اختر --</option>
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>{s.icon} {s.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>الدرس</label>
            <select value={quizLessonId} onChange={(e) => setQuizLessonId(e.target.value)} disabled={!quizSubjectId} required>
              <option value="">-- اختر --</option>
              {quizLessons.map((l) => <option key={l.id} value={l.id}>[{l.unitName}] {l.title}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>نص السؤال</label>
          <input type="text" value={questionText} onChange={(e) => setQuestionText(e.target.value)} placeholder="السؤال هنا" required />
        </div>
        {options.map((opt, i) => (
          <div className="form-group" key={i}>
            <label>الاختيار {i + 1}</label>
            <input type="text" value={opt} onChange={(e) => handleOptionChange(i, e.target.value)} required />
          </div>
        ))}
        <div className="form-group">
          <label>الإجابة الصحيحة</label>
          <select value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} required>
            <option value="">-- اختر --</option>
            <option value="0">الأول</option><option value="1">الثاني</option><option value="2">الثالث</option><option value="3">الرابع</option>
          </select>
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة السؤال</button>
      </form>
    </>
  );
}
