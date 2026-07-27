import { useMemo, useState } from "react";
import { saveLessonMedia, deleteLessonMedia, fetchLessonMedia } from "../../utils/lessonMediaRepository";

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
      alert("اختر المادة واكتب اسم الوحدة.");
      return;
    }
    const newUnit = { id: crypto.randomUUID(), name: newUnitName.trim(), lessons: [] };
    onSubjectsChange((curr) =>
      curr.map((s) =>
        s.id === unitSubjectId ? { ...s, units: [...(s.units || []), newUnit] } : s
      )
    );
    setNewUnitName("");
    alert("تمت إضافة الوحدة.");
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
      alert("اختر المادة والوحدة واكتب عنوان الدرس.");
      return;
    }
    const lessonId = crypto.randomUUID();
    const newLesson = {
      id: lessonId,
      title: newLessonTitle.trim(),
      duration: newLessonDuration.trim() || "30 دقيقة",
      quiz: [],
    };
    // احفظ روابط الفيديو والـ PDF في collection المحمي
    saveLessonMedia(lessonId, {
      video: newLessonVideo.trim() || null,
      pdf: newLessonPdf.trim() || null,
      subjectId: unitSubjectId,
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
    alert("تمت إضافة الدرس.");
  }

  function handleDeleteLesson(subjectId, unitId, lessonId) {
    if (!window.confirm("حذف الدرس؟")) return;
    deleteLessonMedia(lessonId);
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
      alert("اكتب عنوان الدرس.");
      return;
    }
    const { subjectId, unitId, lessonId } = editingLesson;
    // حدّث روابط الفيديو والـ PDF في collection المحمي
    saveLessonMedia(lessonId, {
      video: editVideo.trim() || null,
      pdf: editPdf.trim() || null,
      subjectId,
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
    alert("تم حفظ التعديلات.");
  }

  return (
    <>
      <h1>إدارة الوحدات والدروس</h1>

      {/* Stage & Grade Filter */}
      <div className="admin-form" style={{ marginBottom: "24px" }}>
        <h3>🔍 تصفية حسب المرحلة والصف</h3>
        <div className="form-row">
          <div className="form-group">
            <label>المرحلة</label>
            <select value={unitFilterStage} onChange={(e) => { setUnitFilterStage(e.target.value); setUnitFilterGrade("all"); }}>
              <option value="all">كل المراحل</option>
              <option value="prep">المرحلة الإعدادية</option>
              <option value="secondary">المرحلة الثانوية</option>
            </select>
          </div>
          <div className="form-group">
            <label>الصف الدراسي</label>
            <select value={unitFilterGrade} onChange={(e) => setUnitFilterGrade(e.target.value)}>
              <option value="all">كل الصفوف</option>
              {unitFilterGradeOptions.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>
        {filteredSubjectsForUnits.length > 0 && (
          <p style={{ color: "#64748b", fontSize: "13px", marginTop: "4px" }}>
            عدد المواد المطابقة: {filteredSubjectsForUnits.length}
          </p>
        )}
      </div>

      {/* Add Unit */}
      <form className="admin-form" onSubmit={handleAddUnit} style={{ marginBottom: "24px" }}>
        <h3>إضافة وحدة جديدة</h3>
        <div className="form-row">
          <div className="form-group">
            <label>اختر المادة</label>
            <select value={unitSubjectId} onChange={(e) => { setUnitSubjectId(e.target.value); setLessonUnitId(""); }} required>
              <option value="">-- اختر --</option>
              {filteredSubjectsForUnits.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.name} {s.stages?.includes("prep") ? "[إعدادي]" : ""} {s.stages?.includes("secondary") ? "[ثانوي]" : ""}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>اسم الوحدة</label>
            <input type="text" value={newUnitName} onChange={(e) => setNewUnitName(e.target.value)} placeholder="مثال: الوحدة الأولى - الجبر" required />
          </div>
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة الوحدة</button>
      </form>

      {/* Add Lesson to Unit */}
      <form className="admin-form" onSubmit={handleAddLesson} style={{ marginBottom: "24px" }}>
        <h3>إضافة درس لوحدة</h3>
        <div className="form-row">
          <div className="form-group">
            <label>المادة</label>
            <select value={unitSubjectId} onChange={(e) => { setUnitSubjectId(e.target.value); setLessonUnitId(""); }}>
              <option value="">-- اختر --</option>
              {filteredSubjectsForUnits.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.name} {s.stages?.includes("prep") ? "[إعدادي]" : ""} {s.stages?.includes("secondary") ? "[ثانوي]" : ""}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>الوحدة</label>
            <select value={lessonUnitId} onChange={(e) => setLessonUnitId(e.target.value)} disabled={!unitSubjectId}>
              <option value="">-- اختر الوحدة --</option>
              {(selectedSubjectForUnits?.units || []).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>عنوان الدرس</label>
            <input type="text" value={newLessonTitle} onChange={(e) => setNewLessonTitle(e.target.value)} placeholder="مثال: المبتدأ والخبر" required />
          </div>
          <div className="form-group">
            <label>المدة</label>
            <input type="text" value={newLessonDuration} onChange={(e) => setNewLessonDuration(e.target.value)} placeholder="35 دقيقة" />
          </div>
        </div>
        <div className="form-group">
          <label>رابط الفيديو</label>
          <input type="url" value={newLessonVideo} onChange={(e) => setNewLessonVideo(e.target.value)} placeholder="رابط يوتيوب أو ملف مباشر" />
        </div>
        <div className="form-group">
          <label>رابط PDF</label>
          <input type="url" value={newLessonPdf} onChange={(e) => setNewLessonPdf(e.target.value)} placeholder="https://..." />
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
              <div key={unit.id} style={{ border: "1px solid #e2e8f0", borderRadius: "12px", padding: "16px", marginBottom: "16px", background: "#f8fafc" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h4 style={{ color: "#1e293b", margin: 0 }}>📂 الوحدة {uIdx + 1}: {unit.name}</h4>
                  <button type="button" className="btn-delete" onClick={() => handleDeleteUnit(unitSubjectId, unit.id)}>حذف الوحدة</button>
                </div>
                {(unit.lessons || []).length === 0 ? (
                  <p style={{ color: "#94a3b8", fontSize: "14px", padding: "8px" }}>لا توجد دروس — أضف درسًا من النموذج أعلاه.</p>
                ) : (
                  <div style={{ display: "grid", gap: "8px" }}>
                    {unit.lessons.map((lesson, lIdx) => {
                      const isEditing = editingLesson &&
                        String(editingLesson.subjectId) === String(unitSubjectId) &&
                        String(editingLesson.unitId) === String(unit.id) &&
                        String(editingLesson.lessonId) === String(lesson.id);

                      return (
                        <div key={lesson.id}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: isEditing ? "#eff6ff" : "#fff", padding: "10px 14px", borderRadius: "8px", border: "1px solid", borderColor: isEditing ? "#2563eb" : "#e2e8f0" }}>
                            <span>📄 {lIdx + 1}. {lesson.title} <span style={{ color: "#94a3b8", fontSize: "12px" }}>({lesson.duration})</span></span>
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button type="button" onClick={() => isEditing ? cancelEdit() : startEditLesson(unitSubjectId, unit.id, lesson)} style={{ fontSize: "12px", padding: "4px 10px", borderRadius: "6px", border: "1px solid #2563eb", background: isEditing ? "#fff" : "#eff6ff", color: "#2563eb", cursor: "pointer" }}>
                                {isEditing ? "إلغاء" : "تعديل ✏️"}
                              </button>
                              <button type="button" className="btn-delete" style={{ fontSize: "12px", padding: "4px 10px" }} onClick={() => handleDeleteLesson(unitSubjectId, unit.id, lesson.id)}>حذف</button>
                            </div>
                          </div>

                          {isEditing && (
                            <div style={{ padding: "14px", background: "#f8fafc", border: "1px solid #2563eb", borderRadius: "0 0 8px 8px", marginTop: "-1px" }}>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                                <div>
                                  <label style={{ fontSize: "13px", color: "#64748b", display: "block", marginBottom: "4px" }}>عنوان الدرس</label>
                                  <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }} />
                                </div>
                                <div>
                                  <label style={{ fontSize: "13px", color: "#64748b", display: "block", marginBottom: "4px" }}>المدة</label>
                                  <input type="text" value={editDuration} onChange={(e) => setEditDuration(e.target.value)} placeholder="35 دقيقة" style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }} />
                                </div>
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                                <div>
                                  <label style={{ fontSize: "13px", color: "#64748b", display: "block", marginBottom: "4px" }}>رابط الفيديو</label>
                                  <input type="url" value={editVideo} onChange={(e) => setEditVideo(e.target.value)} placeholder="رابط يوتيوب أو mp4" style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }} />
                                </div>
                                <div>
                                  <label style={{ fontSize: "13px", color: "#64748b", display: "block", marginBottom: "4px" }}>رابط PDF</label>
                                  <input type="url" value={editPdf} onChange={(e) => setEditPdf(e.target.value)} placeholder="https://..." style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "14px", boxSizing: "border-box" }} />
                                </div>
                              </div>
                              <button type="button" onClick={handleSaveEdit} style={{ padding: "8px 20px", borderRadius: "6px", border: "none", background: "#16a34a", color: "#fff", fontWeight: "bold", cursor: "pointer", fontSize: "14px" }}>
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
        <div className="admin-form" style={{ marginTop: "24px", background: "#fefce8", borderColor: "#fde047" }}>
          <h3 style={{ color: "#a16207" }}>⚠️ دروس قديمة (غير مصنفة في وحدات)</h3>
          <p style={{ color: "#854d0e", fontSize: "14px" }}>هذه الدروس من النسخة القديمة. أنشئ وحدات وانقلها، أو احذفها.</p>
          {(selectedSubjectForUnits.lessons || []).map((lesson) => (
            <div key={lesson.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "10px 14px", borderRadius: "8px", border: "1px solid #fde047", marginBottom: "8px" }}>
              <span>📄 {lesson.title} <span style={{ color: "#94a3b8", fontSize: "12px" }}>({lesson.duration})</span></span>
              <button type="button" className="btn-delete" style={{ fontSize: "12px", padding: "4px 10px" }} onClick={() => handleDeleteLegacyLesson(unitSubjectId, lesson.id)}>حذف</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
