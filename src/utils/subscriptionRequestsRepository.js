// مستودع طلبات الاشتراك — إنشاء، جلب، معالجة
import { db, auth } from "./firebase.js";
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  addDoc,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
import { fetchPlanById } from "./plansRepository.js";

const REQUESTS_COLLECTION = "subscriptionRequests";

// مدة كل خطة بالأيام
const PLAN_DAYS = {
  monthly: 30,
  quarterly: 90,
  annual: 365,
};

/**
 * ينشئ طلب اشتراك جديد — يتحقق من عدم وجود طلب مكرر.
 * يجلب السعر واسم الخطة من Firestore مباشرة (مش من العميل).
 */
export async function createSubscriptionRequest(planId) {
  const user = auth.currentUser;
  if (!user) throw new Error("يجب تسجيل الدخول أولاً");

  // نجيب البيانات الحقيقية للخطة من Firestore
  const plan = await fetchPlanById(planId);
  if (!plan) throw new Error("الخطة غير موجودة");
  if (!plan.active) throw new Error("هذه الخطة غير متاحة حاليًا");

  const planName = plan.name;
  const planPrice = plan.price;

  // منع الطلبات المكررة: تحقق من وجود طلب pending لنفس الباقة
  try {
    const existingQuery = query(
      collection(db, REQUESTS_COLLECTION),
      where("userId", "==", user.uid),
      where("planId", "==", planId),
      where("status", "==", "pending")
    );
    const existingSnap = await getDocs(existingQuery);
    if (!existingSnap.empty) {
      return { id: existingSnap.docs[0].id, status: "already_pending" };
    }
  } catch (e) {
    // لو القواعد منعت الاستعلام، نكمل ونحاول الإنشاء
    console.warn("تعذر التحقق من الطلبات الموجودة:", e.message);
  }

  try {
    const requestRef = await addDoc(collection(db, REQUESTS_COLLECTION), {
      userId: user.uid,
      userEmail: user.email,
      planId,
      planName,
      planPrice,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    return { id: requestRef.id, status: "pending" };
  } catch (error) {
    console.error("تعذر إنشاء طلب الاشتراك:", error);
    throw error;
  }
}

/**
 * يجيب طلبات الاشتراك الخاصة بالطالب الحالي.
 */
export async function fetchMySubscriptionRequests() {
  const user = auth.currentUser;
  if (!user) return [];

  try {
    const q = query(
      collection(db, REQUESTS_COLLECTION),
      where("userId", "==", user.uid)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("تعذر جلب طلبات الاشتراك:", error);
    return [];
  }
}

/**
 * يجيب كل طلبات الاشتراك — للأدمن فقط.
 */
export async function fetchAllSubscriptionRequests() {
  try {
    const snapshot = await getDocs(collection(db, REQUESTS_COLLECTION));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("تعذر جلب طلبات الاشتراك:", error);
    return [];
  }
}

/**
 * يعالج طلب اشتراك: يقبله أو يرفضه — أدمن فقط.
 * لو قُبل: يُفعّل الاشتراك للطالب بالمدة المناسبة للخطة.
 * يستخدم runTransaction لضمان أن الكتابتين تحدثان معًا أو لا تحدثان.
 */
export async function processSubscriptionRequest(requestId, action) {
  try {
    const requestRef = doc(db, REQUESTS_COLLECTION, requestId);
    const snap = await getDoc(requestRef);
    if (!snap.exists()) throw new Error("الطلب غير موجود");

    const requestData = snap.data();
    const studentRef = doc(db, "students", requestData.userId);

    if (action === "approve") {
      const days = PLAN_DAYS[requestData.planId] || 30;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + days);

      // معاملة ذرية: إما الاتنين يحصلوا معًا أو محدش يحصل
      await runTransaction(db, async (transaction) => {
        // تفعيل الاشتراك للطالب
        transaction.update(studentRef, {
          subscription: {
            status: "active",
            plan: requestData.planId,
            startedAt: new Date().toISOString(),
            expiresAt: expiresAt.toISOString(),
          },
        });

        // تحديث حالة الطلب
        transaction.update(requestRef, {
          status: "approved",
          processedAt: serverTimestamp(),
          days,
        });
      });
    } else {
      await updateDoc(requestRef, {
        status: "rejected",
        processedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error("تعذر معالجة طلب الاشتراك:", error);
    throw error;
  }
}
