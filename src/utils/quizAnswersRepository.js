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
 * يبني مفتاح المستند المركّب من subjectId و lessonId.
 * يمنع تداخل معرفات الدروس الرقمية المتكررة بين المواد المختلفة.
 */
export function quizAnswersKey(subjectId, lessonId) {
  return `${String(subjectId)}:${String(lessonId)}`;
}

/**
 * يجيب إجابات اختبار درس محدد.
 * يُستدعى وقت الاختبار للتصحيح التلقائي (من وظيفة التصحيح أو لوحة الأدمن).
 */
export async function fetchQuizAnswers(subjectId, lessonId) {
  try {
    const compositeKey = quizAnswersKey(subjectId, lessonId);
    let snap = await getDoc(
      doc(db, QUIZ_ANSWERS_COLLECTION, compositeKey)
    );
    if (snap.exists()) {
      return snap.data().answers || [];
    }

    // توافق مع البيانات القديمة المخزنة بالمفتاح المفرد
    snap = await getDoc(
      doc(db, QUIZ_ANSWERS_COLLECTION, String(lessonId))
    );
    if (snap.exists()) {
      return snap.data().answers || [];
    }
  } catch (error) {
    console.error("تعذر جلب إجابات الاختبار:", error);
  }
  return [];
}

/**
 * يحفظ إجابات اختبار درس بالمفتاح المركّب.
 * يُستدعى من لوحة الأدمن عند إضافة/تعديل أسئلة.
 */
export async function saveQuizAnswers(subjectId, lessonId, questions) {
  try {
    // نستخرج الإجابات فقط من الأسئلة
    const answers = (questions || []).map((q) => ({
      id: q.id,
      type: q.type || "mcq",
      correct: q.correct,
      correctAnswers: q.correctAnswers || null,
      modelAnswer: q.modelAnswer || null,
    }));

    const key = quizAnswersKey(subjectId, lessonId);
    await setDoc(doc(db, QUIZ_ANSWERS_COLLECTION, key), {
      lessonId: String(lessonId),
      subjectId: String(subjectId),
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
 * يحذف إجابات اختبار درس (بالمفتاح المركّب).
 * يُستدعى من لوحة الأدمن عند حذف درس.
 */
export async function deleteQuizAnswers(subjectId, lessonId) {
  try {
    const compositeKey = quizAnswersKey(subjectId, lessonId);
    await deleteDoc(doc(db, QUIZ_ANSWERS_COLLECTION, compositeKey));
    return true;
  } catch (error) {
    console.error("تعذر حذف إجابات الاختبار:", error);
    return false;
  }
}
