// مستودع محتوى الدروس المحمي — روابط الفيديو والـ PDF
// هذا المحتوى منفصل عن البيانات العامة لأنه يتطلب اشتراك نشط
import { db } from "./firebase.js";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
} from "firebase/firestore";

const LESSON_MEDIA_COLLECTION = "lessonMedia";

/**
 * يبني مفتاح المستند المركّب من subjectId و lessonId.
 * يمنع تداخل معرفات الدروس الرقمية المتكررة بين المواد المختلفة.
 */
export function lessonMediaKey(subjectId, lessonId) {
  return `${String(subjectId)}:${String(lessonId)}`;
}

/**
 * يجيب محتوى درس محدد (روابط الفيديو والـ PDF).
 * يُستدعى فقط بعد التحقق من أن الطالب مشترك.
 * يقرأ المفتاح المركّب أولاً ثم يعود للمفتاح القديم (توافق مؤقت).
 */
export async function fetchLessonMedia(subjectId, lessonId) {
  try {
    const compositeKey = lessonMediaKey(subjectId, lessonId);
    let snap = await getDoc(
      doc(db, LESSON_MEDIA_COLLECTION, compositeKey)
    );
    if (snap.exists()) return snap.data();

    // توافق مع البيانات القديمة المخزنة بالمفتاح المفرد
    snap = await getDoc(
      doc(db, LESSON_MEDIA_COLLECTION, String(lessonId))
    );
    if (snap.exists()) return snap.data();
  } catch (error) {
    console.error("تعذر جلب محتوى الدرس:", error);
  }
  return null;
}

/**
 * يحفظ محتوى درس (روابط الفيديو والـ PDF) بالمفتاح المركّب.
 * يُستدعى من لوحة الأدمن عند إضافة/تعديل درس.
 */
export async function saveLessonMedia(subjectId, lessonId, media) {
  try {
    const key = lessonMediaKey(subjectId, lessonId);
    await setDoc(doc(db, LESSON_MEDIA_COLLECTION, key), {
      lessonId: String(lessonId),
      subjectId: String(subjectId),
      video: media?.video || null,
      pdf: media?.pdf || null,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("تعذر حفظ محتوى الدرس:", error);
    return false;
  }
}

/**
 * يحذف محتوى درس (بالمفتاح المركّب إن وُجد subjectId، أو المفرد للتوافق).
 * يُستدعى من لوحة الأدمن عند حذف درس.
 */
export async function deleteLessonMedia(subjectId, lessonId) {
  try {
    const compositeKey = lessonMediaKey(subjectId, lessonId);
    await deleteDoc(doc(db, LESSON_MEDIA_COLLECTION, compositeKey));
    return true;
  } catch (error) {
    console.error("تعذر حذف محتوى الدرس:", error);
    return false;
  }
}
