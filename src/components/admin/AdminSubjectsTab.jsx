import { useState } from "react";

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

export default function AdminSubjectsTab({ subjects, onSubjectsChange }) {
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectIcon, setNewSubjectIcon] = useState("📚");
  const [newSubjectDescription, setNewSubjectDescription] = useState("");
  const [selectedGrades, setSelectedGrades] = useState(allGrades.slice(3));
  const [newSubjectStatus, setNewSubjectStatus] = useState("comingSoon");
  const [newSubjectAccess, setNewSubjectAccess] = useState("free");

  function toggleGrade(grade) {
    setSelectedGrades((prev) =>
      prev.includes(grade) ? prev.filter((g) => g !== grade) : [...prev, grade]
    );
  }

  function selectAllGrades(stage) {
    const grades = stageGradeMap[stage];
    setSelectedGrades((prev) => {
      const allSelected = grades.every((g) => prev.includes(g));
      return allSelected
        ? prev.filter((g) => !grades.includes(g))
        : [...new Set([...prev, ...grades])];
    });
  }

  function getAllLessonsFlat(subject) {
    const lessons = [];
    (subject.units || []).forEach((unit) => {
      (unit.lessons || []).forEach((lesson) => {
        lessons.push(lesson);
      });
    });
    return lessons;
  }

  function handleAddSubject(event) {
    event.preventDefault();
    if (!newSubjectName.trim() || !newSubjectDescription.trim()) {
      alert("اكتب اسم المادة ووصفها أولًا.");
      return;
    }
    if (selectedGrades.length === 0) {
      alert("اختر صف دراسي واحد على الأقل.");
      return;
    }
    const stages = [
      ...(selectedGrades.some((g) => g.includes("إعدادي")) ? ["prep"] : []),
      ...(selectedGrades.some((g) => g.includes("ثانوي")) ? ["secondary"] : []),
    ];
    const newSubject = {
      id: crypto.randomUUID(),
      name: newSubjectName.trim(),
      icon: newSubjectIcon,
      description: newSubjectDescription.trim(),
      stages,
      grades: selectedGrades,
      status: newSubjectStatus,
      access: newSubjectAccess,
      units: [],
      lessons: [],
    };
    onSubjectsChange((curr) => [...curr, newSubject]);
    setNewSubjectName("");
    setNewSubjectIcon("📚");
    setNewSubjectDescription("");
    alert("تمت إضافة المادة بنجاح.");
  }

  function handleDeleteSubject(subjectId) {
    if (!window.confirm("هل تريد حذف المادة وكل الدروس التابعة لها؟")) return;
    onSubjectsChange((curr) => curr.filter((s) => s.id !== subjectId));
  }

  function handleUpdateSubjectStatus(subjectId, status) {
    onSubjectsChange((curr) =>
      curr.map((s) => (s.id === subjectId ? { ...s, status } : s))
    );
  }

  return (
    <>
      <h1>إدارة المواد الدراسية</h1>
      <form className="admin-form" onSubmit={handleAddSubject}>
        <h3>إضافة مادة جديدة</h3>
        <div className="form-row">
          <div className="form-group">
            <label>اسم المادة</label>
            <input type="text" value={newSubjectName} onChange={(e) => setNewSubjectName(e.target.value)} placeholder="مثال: التاريخ" required />
          </div>
          <div className="form-group">
            <label>الأيقونة</label>
            <input type="text" value={newSubjectIcon} onChange={(e) => setNewSubjectIcon(e.target.value)} placeholder="📚" required />
          </div>
        </div>
        <div className="form-group">
          <label>وصف المادة</label>
          <textarea value={newSubjectDescription} onChange={(e) => setNewSubjectDescription(e.target.value)} placeholder="اكتب وصفًا مختصرًا" rows="3" required />
        </div>

        <div className="form-group">
          <label>الصفوف الدراسية (اختر صف أو أكثر)</label>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
            <button type="button" onClick={() => selectAllGrades("prep")} style={{ padding: "4px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: stageGradeMap.prep.every((g) => selectedGrades.includes(g)) ? "#2563eb" : "#fff", color: stageGradeMap.prep.every((g) => selectedGrades.includes(g)) ? "#fff" : "#333", cursor: "pointer", fontSize: "12px" }}>
              كل الإعدادية
            </button>
            <button type="button" onClick={() => selectAllGrades("secondary")} style={{ padding: "4px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: stageGradeMap.secondary.every((g) => selectedGrades.includes(g)) ? "#2563eb" : "#fff", color: stageGradeMap.secondary.every((g) => selectedGrades.includes(g)) ? "#fff" : "#333", cursor: "pointer", fontSize: "12px" }}>
              كل الثانوية
            </button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "8px" }}>
            {allGrades.map((grade) => (
              <label key={grade} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 12px", borderRadius: "8px", border: "1px solid", borderColor: selectedGrades.includes(grade) ? "#2563eb" : "#e2e8f0", background: selectedGrades.includes(grade) ? "#eff6ff" : "#fff", cursor: "pointer", fontSize: "14px" }}>
                <input type="checkbox" checked={selectedGrades.includes(grade)} onChange={() => toggleGrade(grade)} style={{ accentColor: "#2563eb" }} />
                {grade}
              </label>
            ))}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>الحالة</label>
            <select value={newSubjectStatus} onChange={(e) => setNewSubjectStatus(e.target.value)}>
              <option value="available">متاحة</option>
              <option value="comingSoon">قيد الإعداد</option>
            </select>
          </div>
          <div className="form-group">
            <label>نوع الوصول</label>
            <select value={newSubjectAccess} onChange={(e) => setNewSubjectAccess(e.target.value)}>
              <option value="free">مجاني</option>
              <option value="premium">يتطلب اشتراكًا</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة المادة</button>
      </form>

      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr><th>المادة</th><th>الصفوف</th><th>الوحدات</th><th>الدروس</th><th>الحالة</th><th>إجراءات</th></tr>
          </thead>
          <tbody>
            {subjects.map((subject) => {
              const totalLessons = getAllLessonsFlat(subject).length;
              return (
                <tr key={subject.id}>
                  <td>{subject.icon} <strong>{subject.name}</strong></td>
                  <td style={{ fontSize: "12px" }}>{(subject.grades || []).join("، ")}</td>
                  <td>{(subject.units || []).length}</td>
                  <td>{totalLessons}</td>
                  <td>
                    <select value={subject.status} onChange={(e) => handleUpdateSubjectStatus(subject.id, e.target.value)}>
                      <option value="available">متاحة</option>
                      <option value="comingSoon">قريبًا</option>
                    </select>
                  </td>
                  <td><button type="button" className="btn-delete" onClick={() => handleDeleteSubject(subject.id)}>حذف</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
