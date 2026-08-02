import { useState } from "react";
import {
  buildSubjectFromForm,
  deriveStages,
  updateSubjectInList,
} from "../../utils/subjectsRepository";
import { useToast } from "../../contexts/useToast.js";
import "../../styles/AdminSubjectsTab.css";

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
  const showToast = useToast();
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectIcon, setNewSubjectIcon] = useState("📚");
  const [newSubjectDescription, setNewSubjectDescription] = useState("");
  const [selectedGrades, setSelectedGrades] = useState(allGrades.slice(3));
  const [newSubjectStatus, setNewSubjectStatus] = useState("comingSoon");
  const [newSubjectAccess, setNewSubjectAccess] = useState("free");
  const [editingSubjectId, setEditingSubjectId] = useState(null);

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

  function resetSubjectForm() {
    setEditingSubjectId(null);
    setNewSubjectName("");
    setNewSubjectIcon("📚");
    setNewSubjectDescription("");
    setSelectedGrades(allGrades.slice(3));
    setNewSubjectStatus("comingSoon");
    setNewSubjectAccess("free");
  }

  function handleAddSubject(event) {
    event.preventDefault();
    if (!newSubjectName.trim() || !newSubjectDescription.trim()) {
      showToast("اكتب اسم المادة ووصفها أولًا.", "error");
      return;
    }
    if (selectedGrades.length === 0) {
      showToast("اختر صف دراسي واحد على الأقل.", "error");
      return;
    }
    const formData = {
      name: newSubjectName,
      icon: newSubjectIcon,
      description: newSubjectDescription,
      grades: selectedGrades,
      status: newSubjectStatus,
      access: newSubjectAccess,
    };
    if (editingSubjectId) {
      onSubjectsChange((curr) =>
        updateSubjectInList(curr, editingSubjectId, {
          id: editingSubjectId,
          name: newSubjectName.trim(),
          icon: newSubjectIcon,
          description: newSubjectDescription.trim(),
          grades: selectedGrades,
          stages: deriveStages(selectedGrades),
          status: newSubjectStatus,
          access: newSubjectAccess,
        })
      );
      showToast("تم تعديل المادة بنجاح.", "success");
    } else {
      const newSubject = buildSubjectFromForm(formData);
      onSubjectsChange((curr) => [...curr, newSubject]);
      showToast("تمت إضافة المادة بنجاح.", "success");
    }
    resetSubjectForm();
  }

  function startEditSubject(subject) {
    setEditingSubjectId(subject.id);
    setNewSubjectName(subject.name);
    setNewSubjectIcon(subject.icon || "📚");
    setNewSubjectDescription(subject.description || "");
    setSelectedGrades(subject.grades || []);
    setNewSubjectStatus(subject.status || "comingSoon");
    setNewSubjectAccess(subject.access || "free");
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

  function handleToggleSubjectAccess(subjectId) {
    onSubjectsChange((curr) =>
      curr.map((s) =>
        s.id === subjectId
          ? { ...s, access: s.access === "premium" ? "free" : "premium" }
          : s
      )
    );
  }

  return (
    <>
      <h1>إدارة المواد الدراسية</h1>
      <form className="admin-form" onSubmit={handleAddSubject}>
        <h3>
          {editingSubjectId ? "تعديل المادة" : "إضافة مادة جديدة"}
        </h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="subject-name">اسم المادة</label>
            <input
              id="subject-name"
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="مثال: التاريخ"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="subject-icon">الأيقونة</label>
            <input
              id="subject-icon"
              type="text"
              value={newSubjectIcon}
              onChange={(e) => setNewSubjectIcon(e.target.value)}
              placeholder="📚"
              required
            />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="subject-description">وصف المادة</label>
          <textarea
            id="subject-description"
            value={newSubjectDescription}
            onChange={(e) => setNewSubjectDescription(e.target.value)}
            placeholder="اكتب وصفًا مختصرًا"
            rows="3"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="subject-grade-0">الصفوف الدراسية (اختر صف أو أكثر)</label>
          <div className="grade-select-buttons">
            <button
              type="button"
              onClick={() => selectAllGrades("prep")}
              className={`grade-select-btn ${stageGradeMap.prep.every((g) => selectedGrades.includes(g)) ? "active" : ""}`}
            >
              كل الإعدادية
            </button>
            <button
              type="button"
              onClick={() => selectAllGrades("secondary")}
              className={`grade-select-btn ${stageGradeMap.secondary.every((g) => selectedGrades.includes(g)) ? "active" : ""}`}
            >
              كل الثانوية
            </button>
          </div>
          <div className="grade-checkboxes-grid">
            {allGrades.map((grade, index) => (
              <label
                key={grade}
                className={`grade-checkbox-label ${selectedGrades.includes(grade) ? "selected" : ""}`}
              >
                <input
                  id={`subject-grade-${index}`}
                  type="checkbox"
                  checked={selectedGrades.includes(grade)}
                  onChange={() => toggleGrade(grade)}
                />
                {grade}
              </label>
            ))}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="subject-status">الحالة</label>
            <select
              id="subject-status"
              value={newSubjectStatus}
              onChange={(e) => setNewSubjectStatus(e.target.value)}
            >
              <option value="available">متاحة</option>
              <option value="comingSoon">قيد الإعداد</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="subject-access">نوع الوصول</label>
            <select
              id="subject-access"
              value={newSubjectAccess}
              onChange={(e) => setNewSubjectAccess(e.target.value)}
            >
              <option value="free">مجاني</option>
              <option value="premium">يتطلب اشتراكًا</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn-admin-submit-large">
          {editingSubjectId ? "حفظ التعديلات" : "إضافة المادة"}
        </button>
        {editingSubjectId && (
          <button
            type="button"
            className="btn-delete btn-cancel"
            onClick={resetSubjectForm}
          >
            إلغاء التعديل
          </button>
        )}
      </form>

      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>المادة</th>
              <th>الصفوف</th>
              <th>الوحدات</th>
              <th>الدروس</th>
              <th>نوع الوصول</th>
              <th>الحالة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((subject) => {
              const totalLessons = getAllLessonsFlat(subject).length;
              return (
                <tr key={subject.id}>
                  <td>
                    {subject.icon} <strong>{subject.name}</strong>
                  </td>
                  <td style={{ fontSize: "12px" }}>
                    {(subject.grades || []).join("، ")}
                  </td>
                  <td>{(subject.units || []).length}</td>
                  <td>{totalLessons}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleToggleSubjectAccess(subject.id)}
                      className={`btn-toggle-access ${subject.access === "premium" ? "premium" : "free"}`}
                    >
                      {subject.access === "premium" ? "اشتراك" : "مجاني"}
                    </button>
                  </td>
                  <td>
                    <select
                      value={subject.status}
                      onChange={(e) =>
                        handleUpdateSubjectStatus(subject.id, e.target.value)
                      }
                    >
                      <option value="available">متاحة</option>
                      <option value="comingSoon">قريبًا</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => startEditSubject(subject)}
                      className="btn-edit"
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      className="btn-delete"
                      onClick={() => handleDeleteSubject(subject.id)}
                    >
                      حذف
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}