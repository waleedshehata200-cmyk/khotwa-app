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
  orderBy,
  limit,
  startAfter,
  addDoc,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";
import { fetchPlanById } from "./plansRepository.js";
import { Timestamp } from "firebase/firestore";

const REQUESTS_COLLECTION = "subscriptionRequests";

// مدة كل خطة بالأيام
const PLAN_DAYS = {
  monthly: 30,
  quarterly: 90,
  annual: 365,
};

// تحويل قيمة expiresAt (Timestamp أو سلسلة ISO) إلى تاريخ
function toSubscriptionExpiryDate(value) {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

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
 * يجيب طلبات الاشتراك — للأدمن فقط.
 * يجيب آخر batchSize طلبات مرتبة بالتاريخ (الأحدث أولاً).
 * لو تم تمرية lastDoc، يجيب الطلبات قبله (Load More).
 */
export async function fetchAllSubscriptionRequests(batchSize = 50, lastDoc = null) {
  try {
    const constraints = [
      orderBy("createdAt", "desc"),
      limit(batchSize),
    ];
    if (lastDoc) {
      constraints.splice(1, 0, startAfter(lastDoc));
    }

    const q = query(collection(db, REQUESTS_COLLECTION), ...constraints);
    const snapshot = await getDocs(q);

    const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    const lastVisible = snapshot.docs[snapshot.docs.length - 1] || null;

    return { requests: docs, lastDoc: lastVisible, hasMore: snapshot.docs.length === batchSize };
  } catch (error) {
    console.error("تعذر جلب طلبات الاشتراك:", error);
    return { requests: [], lastDoc: null, hasMore: false };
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

      // معاملة ذرية: إما الاتنين يحصلوا معًا أو محدش يحصل
      await runTransaction(db, async (transaction) => {
        // لو الطالب عنده اشتراك نشط، نمدّد له بدل ما نستبدله
        const studentSnap = await transaction.get(studentRef);
        const currentStudent = studentSnap.exists ? studentSnap.data() : {};

        let baseExpiry = new Date();
        const current = currentStudent?.subscription;
        if (
          current?.status === "active" &&
          current?.expiresAt &&
          new Date(toSubscriptionExpiryDate(current.expiresAt)) > new Date()
        ) {
          baseExpiry = new Date(toSubscriptionExpiryDate(current.expiresAt));
        }

        const expiresAt = new Date(baseExpiry);
        expiresAt.setDate(expiresAt.getDate() + days);

        // تفعيل الاشتراك للطالب
        transaction.update(studentRef, {
          subscription: {
            status: "active",
            plan: requestData.planId,
            startedAt: new Date().toISOString(),
            expiresAt: Timestamp.fromDate(expiresAt),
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
