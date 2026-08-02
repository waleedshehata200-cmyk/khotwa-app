// اختبارات unit للدوال النقية في quizQuestionsRepository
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
  deleteDoc: vi.fn(),
  collection: vi.fn(),
  getDocs: vi.fn(),
}));

import { stripQuizAnswers } from "./quizQuestionsRepository";

describe("stripQuizAnswers", () => {
  it("يزيل correct/correctAnswers/modelAnswer ويحتفظ بالأسئلة", () => {
    const questions = [
      { id: "q1", question: "س؟", options: ["أ", "ب"], correct: 1 },
      { id: "q2", type: "fill", question: "س2؟", correctAnswers: ["جواب"] },
      { id: "q3", type: "essay", question: "س3؟", modelAnswer: "نص" },
    ];

    const safe = stripQuizAnswers(questions);

    expect(safe[0]).not.toHaveProperty("correct");
    expect(safe[1]).not.toHaveProperty("correctAnswers");
    expect(safe[2]).not.toHaveProperty("modelAnswer");
    expect(safe[0].question).toBe("س؟");
    expect(safe[0].options).toEqual(["أ", "ب"]);
  });

  it("يرجع مصفوفة فارغة لمدخل فارغ", () => {
    expect(stripQuizAnswers([])).toEqual([]);
    expect(stripQuizAnswers(undefined)).toEqual([]);
    expect(stripQuizAnswers(null)).toEqual([]);
  });

  it("لا يعدّل الكائن الأصلي (عمل نسخة وليس تعديل في المكان)", () => {
    const original = [{ id: "q1", question: "س؟", options: ["أ", "ب"], correct: 1 }];
    const copy = JSON.parse(JSON.stringify(original));

    const safe = stripQuizAnswers(original);

    // الكائن الأصلي لم يتأثر
    expect(original).toEqual(copy);
    expect(safe).not.toBe(original);
    expect(safe[0]).not.toBe(original[0]);
  });

  it("يحتفظ بمعرّف السؤال ونوعه وبيانات العرض", () => {
    const questions = [
      { id: "q1", type: "mcq", question: "س؟", options: ["أ", "ب"], correct: 1 },
    ];
    const safe = stripQuizAnswers(questions);
    expect(safe[0]).toEqual({ id: "q1", type: "mcq", question: "س؟", options: ["أ", "ب"] });
  });
});
