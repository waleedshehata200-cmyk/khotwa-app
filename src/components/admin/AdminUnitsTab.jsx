import { useMemo, useState } from "react";
import { saveLessonMedia, deleteLessonMedia, fetchLessonMedia } from "../../utils/lessonMediaRepository";
import { deleteQuizAnswers } from "../../utils/quizAnswersRepository";
import { deleteQuizQuestions } from "../../utils/quizQuestionsRepository";
import { useToast } from "../../contexts/useToast.js";
import { generateId } from "../../utils/idGenerator.js";
import "../../styles/AdminUnitsTab.css";

const allGrades = [
  "الصف الأول الإعدادي",
  "الصف الثاني الإعدادي",
  "الصف الثالث الإعدادي",
  "الصف الأول الثانوي",
  "الصف الثاني الثانوي",
  "الصف الثالث الثانوي",
];

const stageGradeMap = {
  prep: allGrades.slice(0, 3),
  secondary: allGrades.slice(3),
};

export default function AdminUnitsTab({ subjects, onSubjectsChange }) {
  const showToast = useToast();
  const [unitSubjectId, setUnitSubjectId] = useState("");
  const [newUnitName, setNewUnitName] = useState("");
  const [lessonUnitId, setLessonUnitId] = useState("");
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonDuration, setNewLessonDuration] = useState("");
  const [newLessonVideo, setNewLessonVideo] = useState("");
  const [newLessonPdf, setNewLessonPdf] = useState("");

  const [unitFilterStage, setUnitFilterStage] = useState("all");
  const [unitFilterGrade, setUnitFilterGrade] = useState("all");

  const [editingLesson, setEditingLesson] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [editVideo, setEditVideo] = useState("");
  const [editPdf, setEditPdf] = useState("");

  const filteredSubjectsForUnits = useMemo(() => {
    return subjects.filter((s) => {
      if (unitFilterStage !== "all" && !(s.stages || []).includes(unitFilterStage)) return false;
      if (unitFilterGrade !== "all" && !(s.grades || []).includes(unitFilterGrade)) return false;
      return true;
    });
  }, [subjects, unitFilterStage, unitFilterGrade]);

  const unitFilterGradeOptions = useMemo(() => {
    if (unitFilterStage === "all") return allGrades;
    return stageGradeMap[unitFilterStage] || [];
  }, [unitFilterStage]);

  const selectedSubjectForUnits = useMemo(
    () => subjects.find((s) => s.id === unitSubjectId),
    [subjects, unitSubjectId]
  );

  function handleAddUnit(event) {
    event.preventDefault();
    if (!unitSubjectId || !newUnitName.trim()) {
      showToast("اختر المادة واكتب اسم الوحدة.", "error");
      return;
    }
    const newUnit = { id: generateId(), name: newUnitName.trim(), lessons: [] };
    onSubjectsChange((curr) =>
      curr.map((s) =>
        s.id === unitSubjectId ? { ...s, units: [...(s.units || []), newUnit] } : s
      )
    );
    setNewUnitName("");
    showToast("تمت إضافة الوحدة.", "success");
  }

  function handleDeleteUnit(subjectId, unitId) {
    if (!window.confirm("حذف الوحدة وكل دروسها؟")) return;
    onSubjectsChange((curr) =>
      curr.map((s) =>
        s.id === subjectId
          ? { ...s, units: (s.units || []).filter((u) => u.id !== unitId) }
          : s
      )
    );
  }

  function handleAddLesson(event) {
    event.preventDefault();
    if (!unitSubjectId || !lessonUnitId || !newLessonTitle.trim()) {
      showToast("اختر المادة والوحدة واكتب عنوان الدرس.", "error");
      return;
    }
    const lessonId = generateId();
    const newLesson = {
      id: lessonId,
      title: newLessonTitle.trim(),
      duration: newLessonDuration.trim() || "30 دقيقة",
      quiz: [],
    };
    // احفظ روابط الفيديو والـ PDF في collection المحمي
    saveLessonMedia(unitSubjectId, lessonId, {
      video: newLessonVideo.trim() || null,
      pdf: newLessonPdf.trim() || null,
    });
    onSubjectsChange((curr) =>
      curr.map((s) => {
        if (s.id !== unitSubjectId) return s;
        return {
          ...s,
          units: (s.units || []).map((u) =>
            u.id === lessonUnitId
              ? { ...u, lessons: [...(u.lessons || []), newLesson] }
              : u
          ),
        };
      })
    );
    setNewLessonTitle("");
    setNewLessonDuration("");
    setNewLessonVideo("");
    setNewLessonPdf("");
    showToast("تمت إضافة الدرس.", "success");
  }

  function handleDeleteLesson(subjectId, unitId, lessonId) {
    if (!window.confirm("حذف الدرس؟")) return;
    deleteLessonMedia(subjectId, lessonId);
    deleteQuizAnswers(subjectId, lessonId);
    deleteQuizQuestions(subjectId, lessonId);
    onSubjectsChange((curr) =>
      curr.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          units: (s.units || []).map((u) =>
            u.id === unitId
              ? { ...u, lessons: (u.lessons || []).filter((l) => l.id !== lessonId) }
              : u
          ),
        };
      })
    );
  }

  function handleDeleteLegacyLesson(subjectId, lessonId) {
    if (!window.confirm("حذف هذا الدرس القديم؟")) return;
    deleteQuizAnswers(subjectId, lessonId);
    deleteQuizQuestions(subjectId, lessonId);
    onSubjectsChange((curr) =>
      curr.map((s) =>
        s.id === subjectId
          ? { ...s, lessons: (s.lessons || []).filter((l) => l.id !== lessonId) }
          : s
      )
    );
  }

  async function startEditLesson(subjectId, unitId, lesson) {
    setEditingLesson({ subjectId, unitId, lessonId: lesson.id });
    setEditTitle(lesson.title);
    setEditDuration(lesson.duration || "");
    // حمّل روابط الفيديو والـ PDF من collection المحمي
    const media = await fetchLessonMedia(lesson.id);
    setEditVideo(media?.video || "");
    setEditPdf(media?.pdf || "");
  }

  function cancelEdit() {
    setEditingLesson(null);
    setEditTitle("");
    setEditDuration("");
    setEditVideo("");
    setEditPdf("");
  }

  function handleSaveEdit() {
    if (!editingLesson || !editTitle.trim()) {
      showToast("اكتب عنوان الدرس.", "error");
      return;
    }
    const { subjectId, unitId, lessonId } = editingLesson;
    // حدّث روابط الفيديو والـ PDF في collection المحمي
    saveLessonMedia(subjectId, lessonId, {
      video: editVideo.trim() || null,
      pdf: editPdf.trim() || null,
    });
    onSubjectsChange((curr) =>
      curr.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          units: (s.units || []).map((u) => {
            if (u.id !== unitId) return u;
            return {
              ...u,
              lessons: (u.lessons || []).map((l) => {
                if (String(l.id) !== String(lessonId)) return l;
                return {
                  ...l,
                  title: editTitle.trim(),
                  duration: editDuration.trim() || "30 دقيقة",
                };
              }),
            };
          }),
        };
      })
    );
    cancelEdit();
    showToast("تم حفظ التعديلات.", "success");
  }

  return (
    <>
      <h1>إدارة الوحدات والدروس</h1>

      {/* Stage & Grade Filter */}
      <div className="admin-form filter-form" style={{ marginBottom: "24px" }}>
        <h3>🔍 تصفية حسب المرحلة والصف</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="unit-filter-stage">المرحلة</label>
            <select id="unit-filter-stage" value={unitFilterStage} onChange={(e) => { setUnitFilterStage(e.target.value); setUnitFilterGrade("all"); }}>
              <option value="all">كل المراحل</option>
              <option value="prep">المرحلة الإعدادية</option>
              <option value="secondary">المرحلة الثانوية</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="unit-filter-grade">الصف الدراسي</label>
            <select id="unit-filter-grade" value={unitFilterGrade} onChange={(e) => setUnitFilterGrade(e.target.value)}>
              <option value="all">كل الصفوف</option>
              {unitFilterGradeOptions.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>
        {filteredSubjectsForUnits.length > 0 && (
          <p className="filter-info">
            عدد المواد المطابقة: {filteredSubjectsForUnits.length}
          </p>
        )}
      </div>

      {/* Add Unit */}
      <form className="admin-form" onSubmit={handleAddUnit} style={{ marginBottom: "24px" }}>
        <h3>إضافة وحدة جديدة</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="unit-subject">اختر المادة</label>
            <select id="unit-subject" value={unitSubjectId} onChange={(e) => { setUnitSubjectId(e.target.value); setLessonUnitId(""); }} required>
              <option value="">-- اختر --</option>
              {filteredSubjectsForUnits.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.name} {s.stages?.includes("prep") ? "[إعدادي]" : ""} {s.stages?.includes("secondary") ? "[ثانوي]" : ""}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="unit-name">اسم الوحدة</label>
            <input type="text" id="unit-name" value={newUnitName} onChange={(e) => setNewUnitName(e.target.value)} placeholder="مثال: الوحدة الأولى - الجبر" required />
          </div>
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة الوحدة</button>
      </form>

      {/* Add Lesson to Unit */}
      <form className="admin-form" onSubmit={handleAddLesson} style={{ marginBottom: "24px" }}>
        <h3>إضافة درس لوحدة</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="lesson-subject">المادة</label>
            <select id="lesson-subject" value={unitSubjectId} onChange={(e) => { setUnitSubjectId(e.target.value); setLessonUnitId(""); }}>
              <option value="">-- اختر --</option>
              {filteredSubjectsForUnits.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.name} {s.stages?.includes("prep") ? "[إعدادي]" : ""} {s.stages?.includes("secondary") ? "[ثانوي]" : ""}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="lesson-unit">الوحدة</label>
            <select id="lesson-unit" value={lessonUnitId} onChange={(e) => setLessonUnitId(e.target.value)} disabled={!unitSubjectId}>
              <option value="">-- اختر الوحدة --</option>
              {(selectedSubjectForUnits?.units || []).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="lesson-title">عنوان الدرس</label>
            <input type="text" id="lesson-title" value={newLessonTitle} onChange={(e) => setNewLessonTitle(e.target.value)} placeholder="مثال: المبتدأ والخبر" required />
          </div>
          <div className="form-group">
            <label htmlFor="lesson-duration">المدة</label>
            <input type="text" id="lesson-duration" value={newLessonDuration} onChange={(e) => setNewLessonDuration(e.target.value)} placeholder="35 دقيقة" />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="lesson-video">رابط الفيديو</label>
          <input type="url" id="lesson-video" value={newLessonVideo} onChange={(e) => setNewLessonVideo(e.target.value)} placeholder="رابط يوتيوب أو ملف مباشر" />
        </div>
        <div className="form-group">
          <label htmlFor="lesson-pdf">رابط PDF</label>
          <input type="url" id="lesson-pdf" value={newLessonPdf} onChange={(e) => setNewLessonPdf(e.target.value)} placeholder="https://..." />
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة الدرس</button>
      </form>

      {/* Visual overview */}
      {unitSubjectId && selectedSubjectForUnits && (
        <div className="admin-form">
          <h3>📋 هيكل المادة: {selectedSubjectForUnits.name}</h3>
          {(selectedSubjectForUnits.units || []).length === 0 ? (
            <p style={{ color: "#64748b" }}>لا توجد وحدات بعد. أضف وحدة من الأعلى.</p>
          ) : (
            (selectedSubjectForUnits.units || []).map((unit, uIdx) => (
              <div key={unit.id} className="unit-card">
                <div className="unit-card-header">
                  <h4>📂 الوحدة {uIdx + 1}: {unit.name}</h4>
                  <button type="button" className="btn-delete" onClick={() => handleDeleteUnit(unitSubjectId, unit.id)}>حذف الوحدة</button>
                </div>
                {(unit.lessons || []).length === 0 ? (
                  <p className="unit-card-empty">لا توجد دروس — أضف درسًا من النموذج أعلاه.</p>
                ) : (
                  <div style={{ display: "grid", gap: "8px" }}>
                    {unit.lessons.map((lesson, lIdx) => {
                      const isEditing = editingLesson &&
                        String(editingLesson.subjectId) === String(unitSubjectId) &&
                        String(editingLesson.unitId) === String(unit.id) &&
                        String(editingLesson.lessonId) === String(lesson.id);

                      return (
                        <div key={lesson.id}>
                          <div className={`lesson-item ${isEditing ? "editing" : ""}`}>
                            <span className="lesson-info">📄 {lIdx + 1}. {lesson.title} <span className="lesson-duration">({lesson.duration})</span></span>
                            <div className="lesson-actions">
                              <button
                                type="button"
                                onClick={() => isEditing ? cancelEdit() : startEditLesson(unitSubjectId, unit.id, lesson)}
                                className={`lesson-action-btn ${isEditing ? "editing" : ""}`}
                              >
                                {isEditing ? "إلغاء" : "تعديل ✏️"}
                              </button>
                              <button
                                type="button"
                                className="btn-delete"
                                style={{ fontSize: "12px", padding: "4px 10px" }}
                                onClick={() => handleDeleteLesson(unitSubjectId, unit.id, lesson.id)}
                              >
                                حذف
                              </button>
                            </div>
                          </div>

                          {isEditing && (
                            <div className="lesson-edit-form">
                              <div className="form-row">
                                <div>
                                  <label htmlFor="edit-title" style={{ fontSize: "13px", color: "#64748b", display: "block", marginBottom: "4px" }}>عنوان الدرس</label>
                                  <input type="text" id="edit-title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }} />
                                </div>
                                <div>
                                  <label htmlFor="edit-duration" style={{ fontSize: "13px", color: "#64748b", display: "block", marginBottom: "4px" }}>المدة</label>
                                  <input type="text" id="edit-duration" value={editDuration} onChange={(e) => setEditDuration(e.target.value)} placeholder="35 دقيقة" style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }} />
                                </div>
                              </div>
                              <div className="form-row">
                                <div>
                                  <label htmlFor="edit-video" style={{ fontSize: "13px", color: "#64748b", display: "block", marginBottom: "4px" }}>رابط الفيديو</label>
                                  <input type="url" id="edit-video" value={editVideo} onChange={(e) => setEditVideo(e.target.value)} placeholder="رابط يوتيوب أو mp4" style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }} />
                                </div>
                                <div>
                                  <label htmlFor="edit-pdf" style={{ fontSize: "13px", color: "#64748b", display: "block", marginBottom: "4px" }}>رابط PDF</label>
                                  <input type="url" id="edit-pdf" value={editPdf} onChange={(e) => setEditPdf(e.target.value)} placeholder="https://..." style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }} />
                                </div>
                              </div>
                              <button type="button" onClick={handleSaveEdit} className="btn-save">
                                💾 حفظ التعديلات
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Legacy lessons */}
      {unitSubjectId && selectedSubjectForUnits && (selectedSubjectForUnits.lessons || []).length > 0 && (
        <div className="admin-form warning-form">
          <h3>⚠️ دروس قديمة (غير مصنفة في وحدات)</h3>
          <p>هذه الدروس من النسخة القديمة. أنشئ وحدات وانقلها، أو احذفها.</p>
          {(selectedSubjectForUnits.lessons || []).map((lesson) => (
            <div key={lesson.id} className="legacy-lesson-item">
              <span className="lesson-info">📄 {lesson.title} <span className="lesson-duration">({lesson.duration})</span></span>
              <button type="button" className="btn-delete" style={{ fontSize: "12px", padding: "4px 10px" }} onClick={() => handleDeleteLegacyLesson(unitSubjectId, lesson.id)}>حذف</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
