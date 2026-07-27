// مستودع المواد الدراسية — CRUD + migration + cache
import { db } from "./firebase.js";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  deleteDoc,
} from "firebase/firestore";

export const PLATFORM_SUBJECTS_STORAGE_KEY = "platformSubjects";
const SUBJECTS_COLLECTION = "subjects";

// ==================== In-Memory Cache ====================
let subjectsCache = null;
let subjectsCacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000;

// ==================== Local Storage ====================

export function getPlatformSubjects(initialSubjects) {
  try {
    const savedSubjects = localStorage.getItem(PLATFORM_SUBJECTS_STORAGE_KEY);
    if (!savedSubjects) return initialSubjects;
    const subjects = JSON.parse(savedSubjects);
    return Array.isArray(subjects) ? subjects : initialSubjects;
  } catch (error) {
    console.error("تعذر قراءة مواد المنصة:", error);
    return initialSubjects;
  }
}

export function savePlatformSubjects(subjects) {
  localStorage.setItem(PLATFORM_SUBJECTS_STORAGE_KEY, JSON.stringify(subjects));
  return subjects;
}

export function resetPlatformSubjects() {
  localStorage.removeItem(PLATFORM_SUBJECTS_STORAGE_KEY);
}

// ==================== Migration ====================

function migrateSubjectData(subject) {
  const hasLegacyLessons =
    Array.isArray(subject.lessons) && subject.lessons.length > 0;
  const hasUnits = Array.isArray(subject.units) && subject.units.length > 0;
  const noUnitsField = !Array.isArray(subject.units);

  if (hasLegacyLessons && (noUnitsField || !hasUnits)) {
    return {
      ...subject,
      units: [
        {
          id: "legacy",
          name: "الدروس",
          lessons: subject.lessons.map((l, i) => ({
            ...l,
            id: l.id || `legacy-${i}`,
          })),
        },
        ...(subject.units || []),
      ],
      lessons: [],
    };
  }

  if (!Array.isArray(subject.units)) return { ...subject, units: [] };
  return subject;
}

// ==================== Firestore ====================
// المصدر الوحيد للحقيقة هو Firestore.
// initialSubjects تُستخدم فقط كـ fallback في حالة عدم القدرة على الاتصال.
// localStorage يعمل كـ cache للقراءة فقط لتسريع التحميل.

export async function fetchPlatformSubjects(initialSubjects) {
  // 1. In-memory cache (أسرع)
  if (subjectsCache && Date.now() - subjectsCacheTime < CACHE_TTL) {
    return subjectsCache;
  }

  // 2. Firestore (مصدر الحقيقة)
  try {
    const snapshot = await getDocs(collection(db, SUBJECTS_COLLECTION));

    let result;
    if (snapshot.empty) {
      // محاولة تهيئة أولية — ستنجح لو المستخدم أدمن
      try {
        await Promise.all(
          initialSubjects.map((subject) =>
            setDoc(doc(db, SUBJECTS_COLLECTION, String(subject.id)), subject)
          )
        );
      } catch (seedError) {
        // لو مش أدمن، التهيئة ستفشل — نستخدم البيانات الأولية كـ fallback مؤقت
        console.warn("تعذر تهيئة المواد — يحتاج أدمن:", seedError.message);
      }
      result = initialSubjects;
    } else {
      result = snapshot.docs.map((docSnap) =>
        migrateSubjectData(docSnap.data())
      );
    }

    // حفظ في الكاش
    subjectsCache = result;
    subjectsCacheTime = Date.now();
    savePlatformSubjects(result); // cache للقراءة فقط
    return result;
  } catch (error) {
    // 3. Fallback: localStorage cache لو فشل الاتصال
    console.error("تعذر جلب مواد المنصة من Firebase:", error);
    const cached = getPlatformSubjects(null);
    return cached || initialSubjects;
  }
}

export function invalidateSubjectsCache() {
  subjectsCache = null;
  subjectsCacheTime = 0;
}

export async function saveSubjectToPlatform(subject) {
  try {
    await setDoc(doc(db, SUBJECTS_COLLECTION, String(subject.id)), subject);
    invalidateSubjectsCache();
  } catch (error) {
    console.error("تعذر حفظ المادة في Firebase:", error);
  }
}

export async function deleteSubjectFromPlatform(subjectId) {
  try {
    await deleteDoc(doc(db, SUBJECTS_COLLECTION, String(subjectId)));
    invalidateSubjectsCache();
  } catch (error) {
    console.error("تعذر حذف المادة من Firebase:", error);
  }
}
