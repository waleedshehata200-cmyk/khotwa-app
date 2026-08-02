// مستودع أسئلة الاختبارات المحمية
// هذا المستودع يحوي الأسئلة بدون إجابات، ويُقرأ من الطلاب للعرض فقط.
// التصحيح يتم خادمياً عبر Cloud Function (gradeQuiz) التي تقرأ quizAnswers.
import { db } from "./firebase.js";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";

const QUIZ_QUESTIONS_COLLECTION = "quizQuestions";

/**
 * يبني مفتاح المستند المركّب من subjectId و lessonId.
 * يمنع تداخل معرفات الدروس الرقمية المتكررة بين المواد المختلفة.
 */
export function quizQuestionsKey(subjectId, lessonId) {
  return `${String(subjectId)}:${String(lessonId)}`;
}

/**
 * يزيل الإجابات من الأسئلة قبل إرسالها للعميل.
 * @param {Array} questions
 * @returns {Array}
 */
export function stripQuizAnswers(questions) {
  return (questions || []).map((q) => {
    const safe = { ...q };
    delete safe.correct;
    delete safe.correctAnswers;
    delete safe.modelAnswer;
    return safe;
  });
}

/**
 * يجيب أسئلة درس (بدون إجابات) للعرض.
 * يُستدعى من صفحة الاختبار.
 */
export async function fetchQuizQuestions(subjectId, lessonId) {
  try {
    const compositeKey = quizQuestionsKey(subjectId, lessonId);
    let snap = await getDoc(doc(db, QUIZ_QUESTIONS_COLLECTION, compositeKey));
    if (snap.exists()) {
      const data = snap.data();
      return Array.isArray(data.questions) ? data.questions : [];
    }

    // توافق مع البيانات القديمة المخزنة بالمفتاح المفرد
    snap = await getDoc(doc(db, QUIZ_QUESTIONS_COLLECTION, String(lessonId)));
    if (snap.exists()) {
      const data = snap.data();
      return Array.isArray(data.questions) ? data.questions : [];
    }
  } catch (error) {
    console.error("تعذر جلب أسئلة الاختبار:", error);
  }
  return [];
}

/**
 * يحفظ أسئلة درس بدون إجابات بالمفتاح المركّب — مسؤول المحتوى فقط.
 * يُستدعى من لوحة الأدمن عند إضافة أسئلة.
 */
export async function saveQuizQuestions(subjectId, lessonId, { questions }) {
  try {
    const safeQuestions = stripQuizAnswers(questions);
    const key = quizQuestionsKey(subjectId, lessonId);
    await setDoc(doc(db, QUIZ_QUESTIONS_COLLECTION, key), {
      lessonId: String(lessonId),
      subjectId: String(subjectId),
      questions: safeQuestions,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("تعذر حفظ أسئلة الاختبار:", error);
    return false;
  }
}

/**
 * يحذف أسئلة درس (بالمفتاح المركّب) — يُستدعى عند حذف الدرس.
 */
export async function deleteQuizQuestions(subjectId, lessonId) {
  try {
    const compositeKey = quizQuestionsKey(subjectId, lessonId);
    await deleteDoc(doc(db, QUIZ_QUESTIONS_COLLECTION, compositeKey));
    return true;
  } catch (error) {
    console.error("تعذر حذف أسئلة الاختبار:", error);
    return false;
  }
}
