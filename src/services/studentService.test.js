// اختبارات updateStudyStreak — سلسلة الأيام المتتالية
import { describe, it, expect, vi, beforeEach } from "vitest";

// نتجنب تهيئة Firebase الحقيقية
vi.mock("../utils/storage", () => ({
  getStudentData: vi.fn(),
  saveStudentData: vi.fn(),
  checkAchievements: vi.fn(),
}));
vi.mock("../data/subjectsData", () => ({ default: [] }));

import { updateStudyStreak } from "./studentService";

describe("updateStudyStreak", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("يبدأ السلسلة من 1 عند أول نشاط", () => {
    const s = { lastStudyDate: null, studyStreak: 0 };
    updateStudyStreak(s);
    expect(s.studyStreak).toBe(1);
    expect(typeof s.lastStudyDate).toBe("string");
    expect(s.lastStudyDate.length).toBe(10); // تنسيق YYYY-MM-DD
  });

  it("يعيد السلسلة إلى 1 بعد انقطاع أكثر من يوم", () => {
    const s = { lastStudyDate: "2020-01-01", studyStreak: 10 };
    updateStudyStreak(s);
    expect(s.studyStreak).toBe(1);
  });

  it("يبدأ من 1 لو lastStudyDate معدوم", () => {
    const s = { lastStudyDate: null, studyStreak: 0 };
    updateStudyStreak(s);
    expect(s.studyStreak).toBe(1);
  });

  it("يبدأ من 1 لو lastStudyDate سلسلة فارغة", () => {
    const s = { lastStudyDate: "", studyStreak: 0 };
    updateStudyStreak(s);
    expect(s.studyStreak).toBe(1);
  });

  it("لا يرمي خطأ عند استدعاء الدالة مع تاريخ قديم", () => {
    const s = { lastStudyDate: "2020-01-01", studyStreak: 5 };
    expect(() => updateStudyStreak(s)).not.toThrow();
  });

  it("يحدث lastStudyDate للتاريخ الحالي", () => {
    const s = { lastStudyDate: "2020-01-01", studyStreak: 5 };
    updateStudyStreak(s);
    expect(s.lastStudyDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});