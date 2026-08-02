// مستودع إحصائيات المنصة — قراءة مباشرة + زيادة خادمية عند التسجيل
import { db } from "./firebase.js";
import { doc, getDoc } from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";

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
 * يتم عبر Cloud Function خادمية (incrementStudentStats) لأن
 * قواعد Firestore تمنع العميل من الكتابة في stats (منع تزوير العدد).
 */
export async function incrementStudentCount() {
  try {
    const incrementStudentStats = httpsCallable(
      getFunctions(),
      "incrementStudentStats"
    );
    await incrementStudentStats();
  } catch (error) {
    console.warn("تعذر تحديث عدد الطلاب:", error.message);
  }
}
