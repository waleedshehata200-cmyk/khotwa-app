// مستودع إحصائيات المنصة — قراءة فقط + زيادة العدد عند التسجيل
import { db } from "./firebase.js";
import { doc, getDoc, setDoc, increment } from "firebase/firestore";

const STATS_DOC = "platform";
const STATS_COLLECTION = "stats";

/**
 * يجيب إحصائيات المنصة من Firestore.
 * لو المستند مش موجود، بيرجّع قيم افتراضية.
 */
export async function fetchPlatformStats() {
  try {
    const snap = await getDoc(doc(db, STATS_COLLECTION, STATS_DOC));
    if (snap.exists()) return snap.data();
  } catch (error) {
    console.error("تعذر جلب إحصائيات المنصة:", error);
  }
  return { studentCount: 0 };
}

/**
 * يزود عدد الطلاب بواحد — يُستدعى عند تسجيل حساب جديد فقط.
 * يستخدم setDoc مع merge: true و increment لضمان ذرية العملية
 * حتى لو سجّل طالبين في نفس اللحظة.
 */
export async function incrementStudentCount() {
  try {
    const ref = doc(db, STATS_COLLECTION, STATS_DOC);
    await setDoc(ref, { studentCount: increment(1) }, { merge: true });
  } catch (error) {
    console.warn("تعذر تحديث عدد الطلاب:", error.message);
  }
}
