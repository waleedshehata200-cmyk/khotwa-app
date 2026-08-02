// اختبارات unit لـ isSubscriptionActive و canAccessSubject
import { describe, it, expect, vi } from "vitest";

// Mock Firebase modules قبل أي import
vi.mock("./firebase.js", () => ({
  db: {},
  auth: { currentUser: null },
}));

// Mock Firestore functions (مش مستخدمة في الدالتين تحت الاختبار بس لازم موجودة)
vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
}));

import {
  isSubscriptionActive,
  canAccessSubject,
  checkAchievements,
} from "./studentRepository";

// ──────────────────────────────────────────────
// isSubscriptionActive
// ──────────────────────────────────────────────
describe("isSubscriptionActive", () => {
  it("يرجع false لو مفيش student", () => {
    expect(isSubscriptionActive(null)).toBe(false);
    expect(isSubscriptionActive(undefined)).toBe(false);
  });

  it("يرجع false لو مفيش subscription", () => {
    expect(isSubscriptionActive({})).toBe(false);
    expect(isSubscriptionActive({ name: "أحمد" })).toBe(false);
  });

  it("يرجع false لو status مش active", () => {
    const student = {
      subscription: { status: "free", plan: null },
    };
    expect(isSubscriptionActive(student)).toBe(false);
  });

  it("يرجع false لو status rejected", () => {
    const student = {
      subscription: { status: "rejected", plan: "monthly" },
    };
    expect(isSubscriptionActive(student)).toBe(false);
  });

  it("يرجع true لو status active ومفيش expiresAt", () => {
    const student = {
      subscription: { status: "active", plan: "monthly", expiresAt: null },
    };
    expect(isSubscriptionActive(student)).toBe(true);
  });

  it("يرجع true لو status active و expiresAt في المستقبل", () => {
    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);

    const student = {
      subscription: {
        status: "active",
        plan: "annual",
        expiresAt: futureDate.toISOString(),
      },
    };
    expect(isSubscriptionActive(student)).toBe(true);
  });

  it("يرجع false لو status active بس expiresAt في الماضي", () => {
    const pastDate = new Date();
    pastDate.setFullYear(pastDate.getFullYear() - 1);

    const student = {
      subscription: {
        status: "active",
        plan: "monthly",
        expiresAt: pastDate.toISOString(),
      },
    };
    expect(isSubscriptionActive(student)).toBe(false);
  });

  it("يتعامل مع Firestore Timestamp (toDate) في expiresAt", () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    const timestamp = { toDate: () => future };

    const student = {
      subscription: { status: "active", plan: "monthly", expiresAt: timestamp },
    };
    expect(isSubscriptionActive(student)).toBe(true);
  });

  it("يتعامل مع Timestamp ثوانٍ/نانو ثوانٍ في expiresAt", () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    const timestamp = {
      seconds: Math.floor(future.getTime() / 1000),
      nanoseconds: 0,
    };

    const student = {
      subscription: { status: "active", plan: "monthly", expiresAt: timestamp },
    };
    expect(isSubscriptionActive(student)).toBe(true);
  });
});

// ──────────────────────────────────────────────
// canAccessSubject
// ──────────────────────────────────────────────
describe("canAccessSubject", () => {
  const freeSubject = { id: "1", name: "رياضيات", access: "free", stages: ["secondary"] };
  const premiumSecondary = { id: "2", name: "فيزياء", access: "premium", stages: ["secondary"] };
  const premiumPrep = { id: "3", name: "علوم", access: "premium", stages: ["prep"] };
  const premiumBoth = {
    id: "4",
    name: "عربي",
    access: "premium",
    stages: ["prep", "secondary"],
  };

  const freeStudent = {
    stage: "secondary",
    subscription: { status: "free", plan: null, expiresAt: null },
  };

  const activeSecondaryStudent = {
    stage: "secondary",
    subscription: {
      status: "active",
      plan: "monthly",
      expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
  };

  const activePrepStudent = {
    stage: "prep",
    subscription: {
      status: "active",
      plan: "monthly",
      expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
  };

  const expiredStudent = {
    stage: "secondary",
    subscription: {
      status: "active",
      plan: "monthly",
      expiresAt: new Date(Date.now() - 86400000).toISOString(),
    },
  };

  const legacyStudent = {
    stage: "",
    subscription: {
      status: "active",
      plan: "monthly",
      expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
  };

  // المحتوى المجاني
  it("المحتوى المجاني متاح للجميع", () => {
    expect(canAccessSubject(freeStudent, freeSubject)).toBe(true);
    expect(canAccessSubject(activeSecondaryStudent, freeSubject)).toBe(true);
    expect(canAccessSubject(activePrepStudent, freeSubject)).toBe(true);
  });

  // المحتوى المدفوع — طالب مش مشترك
  it("المحتوى المدفوع محروم منه الطالب المجاني", () => {
    expect(canAccessSubject(freeStudent, premiumSecondary)).toBe(false);
    expect(canAccessSubject(freeStudent, premiumPrep)).toBe(false);
  });

  // المحتوى المدفوع — مشترك ومرحلته بتطابق
  it("المشترك بيوصل لمحتوى مرحلته", () => {
    expect(canAccessSubject(activeSecondaryStudent, premiumSecondary)).toBe(true);
    expect(canAccessSubject(activePrepStudent, premiumPrep)).toBe(true);
  });

  // المحتوى المدفوع — مشترك ومرحلته مش بتطابق
  it("المشترك مش بيوصل لمحتوى مرحلة تانية", () => {
    expect(canAccessSubject(activeSecondaryStudent, premiumPrep)).toBe(false);
    expect(canAccessSubject(activePrepStudent, premiumSecondary)).toBe(false);
  });

  // المواد المشتركة بين المرحلتين
  it("المشترك بيوصل المواد المشتركة بين المرحلتين", () => {
    expect(canAccessSubject(activeSecondaryStudent, premiumBoth)).toBe(true);
    expect(canAccessSubject(activePrepStudent, premiumBoth)).toBe(true);
  });

  // اشتراك منتهي
  it("الاشتراك المنتهي = محروم حتى لو المرحلة بتطابق", () => {
    expect(canAccessSubject(expiredStudent, premiumSecondary)).toBe(false);
  });

  // طالب قديم (stage فاضي) — fallback
  it("الطالب القديم (stage فاضي) بيوصل لو مشترك", () => {
    expect(canAccessSubject(legacyStudent, premiumSecondary)).toBe(true);
    expect(canAccessSubject(legacyStudent, premiumPrep)).toBe(true);
  });

  // null/undefined
  it("يتعامل مع null gracefully", () => {
    expect(canAccessSubject(null, freeSubject)).toBe(true);
    expect(canAccessSubject(null, premiumSecondary)).toBe(false);
  });
});

// ──────────────────────────────────────────────
// checkAchievements
// ──────────────────────────────────────────────
describe("checkAchievements", () => {
  it("يفتح studySevenDays عند الوصول لسلسلة 7 أيام", () => {
    const student = {
      achievements: {},
      completedLessons: 0,
      completedQuizzes: 0,
      level: 1,
      studyStreak: 7,
      quizResults: [],
    };
    const result = checkAchievements(student, []);
    expect(result.achievements.studySevenDays).toBe(true);
  });

  it("لا يفتح studySevenDays بدون سلسلة كافية", () => {
    const student = {
      achievements: {},
      completedLessons: 0,
      completedQuizzes: 0,
      level: 1,
      studyStreak: 3,
      quizResults: [],
    };
    const result = checkAchievements(student, []);
    expect(result.achievements.studySevenDays).toBeUndefined();
  });

  it("يفتح unitComplete عند إكمال كل دروس وحدة", () => {
    const student = {
      achievements: {},
      completedLessons: 2,
      completedQuizzes: 0,
      level: 1,
      studyStreak: 0,
      quizResults: [],
      completedLessonIds: ["1:1", "1:2"],
    };
    const subjects = [
      {
        id: 1,
        units: [
          {
            id: "u1",
            lessons: [{ id: 1 }, { id: 2 }],
          },
          {
            id: "u2",
            lessons: [{ id: 3 }],
          },
        ],
      },
    ];
    const result = checkAchievements(student, subjects);
    expect(result.achievements.unitComplete).toBe(true);
    expect(result.achievements.subjectMaster).toBeUndefined();
  });

  it("يفتح subjectMaster عند إكمال كل دروس مادة", () => {
    const student = {
      achievements: {},
      completedLessons: 3,
      completedQuizzes: 0,
      level: 1,
      studyStreak: 0,
      quizResults: [],
      completedLessonIds: ["1:1", "1:2", "1:3"],
    };
    const subjects = [
      {
        id: 1,
        units: [
          {
            id: "u1",
            lessons: [{ id: 1 }, { id: 2 }],
          },
          {
            id: "u2",
            lessons: [{ id: 3 }],
          },
        ],
      },
    ];
    const result = checkAchievements(student, subjects);
    expect(result.achievements.subjectMaster).toBe(true);
  });

  it("لا يفتح unitComplete لو لم تُكمل كل دروس الوحدة", () => {
    const student = {
      achievements: {},
      completedLessons: 1,
      completedQuizzes: 0,
      level: 1,
      studyStreak: 0,
      quizResults: [],
      completedLessonIds: ["1:1"],
    };
    const subjects = [
      {
        id: 1,
        units: [
          {
            id: "u1",
            lessons: [{ id: 1 }, { id: 2 }],
          },
        ],
      },
    ];
    const result = checkAchievements(student, subjects);
    expect(result.achievements.unitComplete).toBeUndefined();
  });
});
