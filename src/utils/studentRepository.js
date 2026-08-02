// مستودع بيانات الطالب — CRUD + إنجازات + طبيعية
import { db, auth } from "./firebase.js";
import { doc, getDoc, setDoc } from "firebase/firestore";

export const STUDENT_STORAGE_KEY = "studentData";

export function getDefaultStudentData() {
  return {
    name: "الطالب",
    email: "",
    grade: "",
    stage: "",

    completedLessons: 0,
    completedLessonIds: [],

    completedQuizzes: 0,
    completedQuizIds: [],
    quizResults: [],

    averageScore: 0,
    lastScore: "0 / 0",
    totalScore: 0,

    level: 1,
    xp: 0,
    nextLevelXP: 100,

    lastStudyDate: null,
    studyStreak: 0,

    subjects: {},

    achievements: {
      firstLesson: false,
      firstQuiz: false,
      studySevenDays: false,
      tenLessons: false,
      fiftyLessons: false,
      subjectMaster: false,
      unitComplete: false,
      quizExcellence: false,
      levelTen: false,
    },

    subscription: {
      status: "free",
      plan: null,
      startedAt: null,
      expiresAt: null,
    },
  };
}

export function normalizeStudentData(data = {}) {
  const defaults = getDefaultStudentData();

  return {
    ...defaults,
    ...data,

    completedLessonIds: Array.isArray(data.completedLessonIds)
      ? data.completedLessonIds
      : [],

    completedQuizIds: Array.isArray(data.completedQuizIds)
      ? data.completedQuizIds
      : [],

    quizResults: Array.isArray(data.quizResults)
      ? data.quizResults
      : [],

    subjects: {
      ...defaults.subjects,
      ...(data.subjects || {}),
    },

    achievements: {
      ...defaults.achievements,
      ...(data.achievements || {}),
    },

    subscription: {
      ...defaults.subscription,
      ...(data.subscription || {}),
    },
  };
}

function getLocalStudentData() {
  try {
    const rawData = localStorage.getItem(STUDENT_STORAGE_KEY);
    return rawData ? normalizeStudentData(JSON.parse(rawData)) : null;
  } catch (error) {
    console.error("تعذر قراءة بيانات الطالب المحلية:", error);
    return null;
  }
}

export async function getStudentData() {
  const localStudent = getLocalStudentData();
  const user = auth.currentUser;

  if (!user) {
    return localStudent || getDefaultStudentData();
  }

  try {
    const studentRef = doc(db, "students", user.uid);
    const snapshot = await getDoc(studentRef);

    if (snapshot.exists()) {
      return normalizeStudentData({
        ...localStudent,
        ...snapshot.data(),
        email: snapshot.data().email || user.email || "",
      });
    }

    const student = normalizeStudentData({
      ...localStudent,
      email: user.email || localStudent?.email || "",
    });

    await setDoc(studentRef, student);
    return student;
  } catch (error) {
    console.error("تعذر جلب بيانات الطالب من Firebase:", error);
    return localStudent || getDefaultStudentData();
  }
}

export async function saveStudentData(data) {
  const student = normalizeStudentData(data);

  localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(student));

  const user = auth.currentUser;

  if (user) {
    try {
      // لا ترسل الحقول المحمية من جهة الطالب (الاشتراك فقط)
      const safeData = { ...student };
      delete safeData.subscription;
      delete safeData.isAdmin;

      await setDoc(doc(db, "students", user.uid), safeData, { merge: true });
    } catch (error) {
      console.error("تعذر حفظ بيانات الطالب في Firebase:", error);
    }
  }

  return student;
}

/**
 * Normalizes a subscription expiry value into a Date (or null).
 * Accepts ISO strings (localStorage) and Firestore Timestamps (Firestore).
 */
export function toSubscriptionExpiryDate(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") {
    return value.toDate();
  }
  if (typeof value.seconds === "number" && value.nanoseconds !== undefined) {
    return new Date(value.seconds * 1000);
  }
  return new Date(value);
}

/**
 * Returns true only when the student has a subscription with status "active"
 * AND the expiresAt date (if present) has NOT passed yet.
 */
export function isSubscriptionActive(student) {
  if (student?.subscription?.status !== "active") return false;
  if (!student.subscription.expiresAt) return true; // no expiry = active forever
  const expiry = toSubscriptionExpiryDate(student.subscription.expiresAt);
  return expiry > new Date();
}

/**
 * Centralized access check: can this student access this subject?
 * - Free subjects → always accessible
 * - Premium subjects → requires active subscription + stage match
 * - Legacy students (empty stage) → fallback to subscription-only check
 */
export function canAccessSubject(student, subject) {
  if (subject.access !== "premium") return true;
  if (!isSubscriptionActive(student)) return false;
  if (student?.stage && Array.isArray(subject.stages) && subject.stages.length > 0) {
    return subject.stages.includes(student.stage);
  }
  return true;
}

/**
 * يحسب الإنجازات ويحدّثها على كائن الطالب.
 *
 * يعتمد على بيانات الطالب فقط، فلا يحتاج لمعرفة بنية المواد.
 * - studySevenDays: يتطلب studyStreak >= 7 (تُحدَّث عبر updateStudyStreak).
 * - unitComplete / subjectMaster: تُحسب من نسبة إكمال الدروس المتاحة
 *   (تُمرَّر subjects اختيارياً عند توفرها لحساب إكمال وحدة/مادة كاملة).
 */
export function checkAchievements(student, subjects) {
  const achievements = student.achievements;

  if (student.completedLessons >= 1) achievements.firstLesson = true;
  if (student.completedQuizzes >= 1) achievements.firstQuiz = true;
  if (student.completedLessons >= 10) achievements.tenLessons = true;
  if (student.completedLessons >= 50) achievements.fiftyLessons = true;
  if (student.level >= 10) achievements.levelTen = true;

  if (student.studyStreak >= 7) achievements.studySevenDays = true;

  if (student.quizResults.some((result) => result.percentage >= 90)) {
    achievements.quizExcellence = true;
  }

  // إنجازا الوحدة/المادة: يتطلبان تمرير قائمة المواد لتحديد اكتمال الوحدة أو المادة.
  if (Array.isArray(subjects) && subjects.length > 0) {
    const completedSet = new Set(student.completedLessonIds || []);
    let anyUnitComplete = false;
    let anySubjectComplete = false;

    for (const subject of subjects) {
      const subjectDone = [].concat(
        ...(subject.units || []).map((unit) =>
          (unit.lessons || []).map((lesson) => `${subject.id}:${lesson.id}`)
        ),
        (subject.lessons || []).map((lesson) => `${subject.id}:${lesson.id}`)
      );
      const subjectCompleted = subjectDone.length > 0
        && subjectDone.every((key) => completedSet.has(key));
      if (subjectCompleted) anySubjectComplete = true;

      for (const unit of subject.units || []) {
        const unitKeys = (unit.lessons || []).map(
          (lesson) => `${subject.id}:${lesson.id}`
        );
        const unitCompleted = unitKeys.length > 0
          && unitKeys.every((key) => completedSet.has(key));
        if (unitCompleted) anyUnitComplete = true;
      }
    }

    if (anyUnitComplete) achievements.unitComplete = true;
    if (anySubjectComplete) achievements.subjectMaster = true;
  }

  return student;
}
