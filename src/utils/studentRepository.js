// مستودع بيانات الطالب — CRUD + إنجازات + طبيعية
import { db, auth } from "./firebase.js";
import { doc, getDoc, setDoc } from "firebase/firestore";

export const STUDENT_STORAGE_KEY = "studentData";

export function getDefaultStudentData() {
  return {
    name: "الطالب",
    email: "",
    grade: "الصف الأول الثانوي",
    stage: "secondary",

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

export function checkAchievements(student) {
  const achievements = student.achievements;

  if (student.completedLessons >= 1) achievements.firstLesson = true;
  if (student.completedQuizzes >= 1) achievements.firstQuiz = true;
  if (student.completedLessons >= 10) achievements.tenLessons = true;
  if (student.completedLessons >= 50) achievements.fiftyLessons = true;
  if (student.level >= 10) achievements.levelTen = true;

  if (student.quizResults.some((result) => result.percentage >= 90)) {
    achievements.quizExcellence = true;
  }

  return student;
}
