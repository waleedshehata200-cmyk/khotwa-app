// مستودع خطط الاشتراك
import { db } from "./firebase.js";
import { doc, setDoc, collection, getDocs, getDoc } from "firebase/firestore";

const PLANS_COLLECTION = "subscriptionPlans";

const defaultPlans = [
  {
    id: "monthly",
    name: "شهري",
    price: 99,
    period: "شهر",
    features: [
      "وصول كامل لكل المواد",
      "جميع الاختبارات والتدريبات",
      "ملفات PDF للمراجعة",
      "دعم فني عبر البريد",
    ],
    popular: false,
    active: true,
  },
  {
    id: "quarterly",
    name: "ربع سنوي",
    price: 249,
    period: "3 شهور",
    discount: "وفر 16%",
    features: [
      "وصول كامل لكل المواد",
      "جميع الاختبارات والتدريبات",
      "ملفات PDF للمراجعة",
      "دعم فني عبر البريد",
      "تحديثات مستمرة للمحتوى",
    ],
    popular: true,
    active: true,
  },
  {
    id: "annual",
    name: "سنوي",
    price: 799,
    period: "سنة",
    discount: "وفر 33%",
    features: [
      "وصول كامل لكل المواد",
      "جميع الاختبارات والتدريبات",
      "ملفات PDF للمراجعة",
      "دعم فني أولوية عبر الواتساب",
      "تحديثات مستمرة للمحتوى",
      "جلسات مراجعة مباشرة",
    ],
    popular: false,
    active: true,
  },
];

export async function fetchSubscriptionPlans() {
  try {
    const snapshot = await getDocs(collection(db, PLANS_COLLECTION));
    if (snapshot.empty) {
      await Promise.all(
        defaultPlans.map((plan) =>
          setDoc(doc(db, PLANS_COLLECTION, plan.id), plan)
        )
      );
      return defaultPlans;
    }
    return snapshot.docs.map((d) => d.data());
  } catch (error) {
    console.error("تعذر جلب خطط الاشتراك:", error);
    return defaultPlans;
  }
}

/**
 * يجيب خطة اشتراك واحدة بمعرفها.
 * يُستخدم للتحقق من السعر الحقيقي عند إنشاء طلب اشتراك.
 */
export async function fetchPlanById(planId) {
  try {
    const snap = await getDoc(doc(db, PLANS_COLLECTION, planId));
    if (snap.exists()) return snap.data();
  } catch (error) {
    console.error("تعذر جلب الخطة:", error);
  }
  return null;
}

export async function saveSubscriptionPlans(plans) {
  try {
    await Promise.all(
      plans.map((plan) =>
        setDoc(doc(db, PLANS_COLLECTION, plan.id), plan)
      )
    );
  } catch (error) {
    console.error("تعذر حفظ خطط الاشتراك:", error);
  }
}
