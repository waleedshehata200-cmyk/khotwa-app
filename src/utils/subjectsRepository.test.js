// اختبارات unit للدوال النقية في subjectsRepository
import { describe, it, expect, vi } from "vitest";

// Mock Firebase modules قبل أي import
vi.mock("./firebase.js", () => ({
  db: {},
  auth: { currentUser: null },
}));

vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  collection: vi.fn(),
  getDocs: vi.fn(),
  deleteDoc: vi.fn(),
}));

import {
  buildSubjectFromForm,
  updateSubjectInList,
  stripQuizAnswersFromSubject,
} from "./subjectsRepository";

// ──────────────────────────────────────────────
// buildSubjectFromForm
// ──────────────────────────────────────────────
describe("buildSubjectFromForm", () => {
  it("يبني مادة جديدة من بيانات النموذج مع المراحل المشتقة", () => {
    const subject = buildSubjectFromForm({
      name: "  التاريخ  ",
      icon: "📚",
      description: "  وصف التاريخ  ",
      grades: ["الصف الأول الإعدادي"],
      status: "available",
      access: "free",
    });
    expect(subject.name).toBe("التاريخ");
    expect(subject.description).toBe("وصف التاريخ");
    expect(subject.stages).toEqual(["prep"]);
    expect(subject.grades).toEqual(["الصف الأول الإعدادي"]);
    expect(subject.status).toBe("available");
    expect(subject.access).toBe("free");
    expect(subject.units).toEqual([]);
    expect(subject.lessons).toEqual([]);
    expect(subject.id).toBeTruthy();
  });

  it("يشتق مرحلتين عند اختيار صفوف من المرحلتين", () => {
    const subject = buildSubjectFromForm({
      name: "اللغة العربية",
      icon: "📖",
      description: "شرح",
      grades: ["الصف الأول الإعدادي", "الصف الأول الثانوي"],
      status: "available",
      access: "free",
    });
    expect(subject.stages).toEqual(["prep", "secondary"]);
  });

  it("يشتق secondary فقط للصفوف الثانوية", () => {
    const subject = buildSubjectFromForm({
      name: "الفيزياء",
      icon: "⚛️",
      description: "شرح",
      grades: ["الصف الثالث الثانوي"],
      status: "comingSoon",
      access: "premium",
    });
    expect(subject.stages).toEqual(["secondary"]);
  });
});

// ──────────────────────────────────────────────
// updateSubjectInList
// ──────────────────────────────────────────────
describe("updateSubjectInList", () => {
  const subjects = [
    { id: "1", name: "الرياضيات", units: [{ id: "u1" }] },
    { id: "2", name: "الفيزياء", units: [] },
  ];

  it("يحدّث المادة المطابقة فقط مع الحفاظ على الوحدات", () => {
    const result = updateSubjectInList(subjects, "1", {
      name: "رياضيات متقدمة",
    });
    expect(result[0].name).toBe("رياضيات متقدمة");
    expect(result[0].units).toEqual([{ id: "u1" }]);
    expect(result[1]).toBe(subjects[1]);
  });

  it("يرجع نسخة جديدة ولا يعدّل المصفوفة الأصلية", () => {
    const result = updateSubjectInList(subjects, "2", { name: "فيزياء ٢" });
    expect(result).not.toBe(subjects);
    expect(subjects[1].name).toBe("الفيزياء");
  });

  it("يترك المصفوفة كما هي لو المادة غير موجودة", () => {
    const result = updateSubjectInList(subjects, "999", { name: "x" });
    expect(result).toHaveLength(2);
    expect(result[0]).toBe(subjects[0]);
  });

  it("يقارن المعرفات نصياً لتفادي مشاكل النوع", () => {
    const result = updateSubjectInList(subjects, 1, { name: "محدثة" });
    expect(result[0].name).toBe("محدثة");
  });
});

// ──────────────────────────────────────────────
// stripQuizAnswersFromSubject
// ──────────────────────────────────────────────
describe("stripQuizAnswersFromSubject", () => {
  it("يزيل correct/correctAnswers/modelAnswer من كل أسئلة الدروس", () => {
    const subject = {
      id: "1",
      name: "الرياضيات",
      units: [
        {
          id: "u1",
          lessons: [
            {
              id: "l1",
              title: "درس",
              quiz: [
                { id: "q1", question: "س؟", options: ["أ", "ب"], correct: 1 },
                { id: "q2", type: "fill", question: "س2؟", correctAnswers: ["جواب"] },
                { id: "q3", type: "essay", question: "س3؟", modelAnswer: "نص" },
              ],
            },
          ],
        },
      ],
    };

    const stripped = stripQuizAnswersFromSubject(subject);
    const quiz = stripped.units[0].lessons[0].quiz;

    expect(quiz[0]).not.toHaveProperty("correct");
    expect(quiz[1]).not.toHaveProperty("correctAnswers");
    expect(quiz[2]).not.toHaveProperty("modelAnswer");
    // الأسئلة والخيارات تبقى
    expect(quiz[0].question).toBe("س؟");
    expect(quiz[0].options).toEqual(["أ", "ب"]);
  });

  it("لا يغيّر المواد بلا أسئلة", () => {
    const subject = { id: "2", name: "فيزياء", units: [{ id: "u1", lessons: [] }] };
    const stripped = stripQuizAnswersFromSubject(subject);
    expect(stripped.units[0].lessons).toEqual([]);
  });

  it("لا يعدّل الكائن الأصلي (نسخة وليس تعديل في المكان)", () => {
    const subject = {
      id: "3",
      name: "كيمياء",
      units: [
        {
          id: "u1",
          lessons: [
            { id: "l1", title: "درس", quiz: [{ id: "q1", correct: 2, question: "س؟" }] },
          ],
        },
      ],
    };
    const copy = JSON.parse(JSON.stringify(subject));

    const stripped = stripQuizAnswersFromSubject(subject);

    expect(subject).toEqual(copy);
    expect(stripped).not.toBe(subject);
    expect(stripped.units[0].lessons[0].quiz[0].question).toBe("س؟");
  });

  it("يتحمل مادة بدون units أو lessons", () => {
    const stripped = stripQuizAnswersFromSubject({ id: "4", name: "تاريخ" });
    expect(stripped.units).toEqual([]);
  });
});
