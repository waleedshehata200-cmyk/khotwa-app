// مستودع محتوى الدروس المحمي — روابط الفيديو والـ PDF
// هذا المحتوى منفصل عن البيانات العامة لأنه يتطلب اشتراك نشط
import { db } from "./firebase.js";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
} from "firebase/firestore";

const LESSON_MEDIA_COLLECTION = "lessonMedia";

/**
 * يجيب محتوى درس محدد (روابط الفيديو والـ PDF).
 * يُستدعى فقط بعد التحقق من أن الطالب مشترك.
 */
export async function fetchLessonMedia(lessonId) {
  try {
    const snap = await getDoc(doc(db, LESSON_MEDIA_COLLECTION, String(lessonId)));
    if (snap.exists()) return snap.data();
  } catch (error) {
    console.error("تعذر جلب محتوى الدرس:", error);
  }
  return null;
}

/**
 * يحفظ محتوى درس (روابط الفيديو والـ PDF).
 * يُستدعى من لوحة الأدمن عند إضافة/تعديل درس.
 */
export async function saveLessonMedia(lessonId, media) {
  try {
    await setDoc(doc(db, LESSON_MEDIA_COLLECTION, String(lessonId)), {
      lessonId: String(lessonId),
      video: media.video || null,
      pdf: media.pdf || null,
      subjectId: media.subjectId || null,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("تعذر حفظ محتوى الدرس:", error);
    return false;
  }
}

/**
 * يحذف محتوى درس.
 * يُستدعى من لوحة الأدمن عند حذف درس.
 */
export async function deleteLessonMedia(lessonId) {
  try {
    await deleteDoc(doc(db, LESSON_MEDIA_COLLECTION, String(lessonId)));
    return true;
  } catch (error) {
    console.error("تعذر حذف محتوى الدرس:", error);
    return false;
  }
}
