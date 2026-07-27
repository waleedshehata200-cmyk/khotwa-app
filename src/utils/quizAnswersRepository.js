// مستودع إجابات الاختبارات المحمي
// منفصل عن بيانات الدروس العامة لأن الإجابات يجب ألا يراها الطالب قبل الإجابة
import { db } from "./firebase.js";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
} from "firebase/firestore";

const QUIZ_ANSWERS_COLLECTION = "quizAnswers";

/**
 * يجيب إجابات اختبار درس محدد.
 * يُستدعى وقت الاختبار للتصحيح التلقائي.
 */
export async function fetchQuizAnswers(lessonId) {
  try {
    const snap = await getDoc(doc(db, QUIZ_ANSWERS_COLLECTION, String(lessonId)));
    if (snap.exists()) {
      const data = snap.data();
      return data.answers || [];
    }
  } catch (error) {
    console.error("تعذر جلب إجابات الاختبار:", error);
  }
  return [];
}

/**
 * يحفظ إجابات اختبار درس.
 * يُستدعى من لوحة الأدمن عند إضافة/تعديل أسئلة.
 */
export async function saveQuizAnswers(lessonId, questions) {
  try {
    // نستخرج الإجابات فقط من الأسئلة
    const answers = questions.map((q) => ({
      id: q.id,
      type: q.type || "mcq",
      correct: q.correct,
      correctAnswers: q.correctAnswers || null,
      modelAnswer: q.modelAnswer || null,
    }));

    await setDoc(doc(db, QUIZ_ANSWERS_COLLECTION, String(lessonId)), {
      lessonId: String(lessonId),
      answers,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("تعذر حفظ إجابات الاختبار:", error);
    return false;
  }
}

/**
 * يحذف إجابات اختبار درس.
 * يُستدعى من لوحة الأدمن عند حذف درس.
 */
export async function deleteQuizAnswers(lessonId) {
  try {
    await deleteDoc(doc(db, QUIZ_ANSWERS_COLLECTION, String(lessonId)));
    return true;
  } catch (error) {
    console.error("تعذر حذف إجابات الاختبار:", error);
    return false;
  }
}
