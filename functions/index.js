/**
 * Cloud Functions لمنصة خطوة.
 *
 * - gradeQuiz: تصحيح الاختبارات خادمياً (الأسئلة بدون إجابات تصل للعميل،
 *   والإجابات الصحيحة تُقرأ هنا من quizAnswers ولا تصل أبداً للعميل).
 */

const { setGlobalOptions } = require("firebase-functions");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

// For cost control, you can set the maximum number of containers that can be
// running at the same time. This helps mitigate the impact of unexpected
// traffic spikes by instead downgrading performance. This limit is a
// per-function limit. You can override the limit for each function using the
// `maxInstances` option in the function's options, e.g.
// `onRequest({ maxInstances: 5 }, (req, res) => { ... })`.
// NOTE: setGlobalOptions does not apply to functions using the v1 API. V1
// functions should each use functions.runWith({ maxInstances: 10 }) instead.
// In the v1 API, each function can only serve one request per container, so
// this will be the maximum concurrent request count.
setGlobalOptions({ maxInstances: 10 });

initializeApp();

function normalizeAnswer(text) {
  return String(text || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function isSubscriptionActive(student) {
  if (!student?.subscription || student.subscription.status !== "active") {
    return false;
  }
  if (!student.subscription.expiresAt) return true;
  const expiry = student.subscription.expiresAt.toDate
    ? student.subscription.expiresAt.toDate()
    : new Date(student.subscription.expiresAt);
  return expiry > new Date();
}

function canAccessSubject(student, subject) {
  if (subject.access !== "premium") return true;
  if (!isSubscriptionActive(student)) return false;
  if (student?.stage && Array.isArray(subject.stages) && subject.stages.length > 0) {
    return subject.stages.includes(student.stage);
  }
  return true;
}

/**
 * يزيد عدد طلاب المنصة بواحد — يُستدعى خادمياً عند التسجيل فقط.
 * يمنع تزوير العدد من العميل (قواعد stats تمنع كتابة العميل الآن).
 */
exports.incrementStudentStats = onCall(async (request) => {
  const db = getFirestore();
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "يجب تسجيل الدخول أولاً.");
  }

  // منع إعادة الاستدعاء عبر transaction ذرّية (يغلق TOCTOU race):
  // يُقرأ، يُتحقق، ثم يُكتب ضمن معاملة واحدة.
  const studentRef = db.collection("students").doc(request.auth.uid);
  const statsRef = db.collection("stats").doc("platform");

  await db.runTransaction(async (tx) => {
    const studentSnap = await tx.get(studentRef);
    const studentData = studentSnap.exists ? studentSnap.data() : {};
    if (studentData.statsIncremented === true) {
      throw new HttpsError("already-exists", "تم احتسابك بالفعل.");
    }
    tx.set(statsRef, { studentCount: FieldValue.increment(1) }, { merge: true });
    tx.set(studentRef, { statsIncremented: true }, { merge: true });
  });

  return { ok: true };
});

/**
 * يصحّح اختبار درس خادمياً.
 * الإجابات الصحيحة تُقرأ من quizAnswers (محمية) ولا تمر أبداً عبر العميل.
 */
exports.gradeQuiz = onCall(async (request) => {
  const db = getFirestore();
  const auth = request.auth;

  if (!auth) {
    throw new HttpsError("unauthenticated", "يجب تسجيل الدخول أولاً.");
  }

  // طلاب بدون بريد مُفعّل لا يخوضون الاختبارات
  if (!auth.token.email_verified) {
    throw new HttpsError("unauthenticated", "فعّل بريدك الإلكتروني أولاً.");
  }

  const { lessonId, subjectId, answers } = request.data || {};
  if (!lessonId || !subjectId || !Array.isArray(answers)) {
    throw new HttpsError("invalid-argument", "بيانات الاختبار غير صالحة.");
  }
  if (answers.length > 200) {
    throw new HttpsError("invalid-argument", "عدد الإجابات كبير جداً.");
  }

  // اقرأ أسئلة الدرس للتحقق من أن الدرس ينتمي فعلاً للمادة المرسلة
  // (يمنع تصحيح مادة مميزة عبر تمرير subjectId لمادة مجانية)
  // يُقرأ بالمفتاح المركّب أولاً (subjectId:lessonId) ثم بالمفتاح القديم (lessonId)
  const questionsRef = db.collection("quizQuestions").doc(String(lessonId));
  const questionsSnap = await questionsRef.get();
  let questionsDoc = null;
  if (questionsSnap.exists) {
    questionsDoc = questionsSnap.data();
    if (questionsDoc.subjectId && String(questionsDoc.subjectId) !== String(subjectId)) {
      throw new HttpsError("permission-denied", "الاختبار لا ينتمي لهذه المادة.");
    }
  } else {
    const compositeQuestionsRef = db
      .collection("quizQuestions")
      .doc(`${String(subjectId)}:${String(lessonId)}`);
    const compositeSnap = await compositeQuestionsRef.get();
    if (compositeSnap.exists) {
      questionsDoc = compositeSnap.data();
    }
  }
  if (!questionsDoc) {
    throw new HttpsError("not-found", "لا توجد أسئلة معتمدة لهذا الاختبار.");
  }

  // تحقق الوصول: يجب أن يكون المستخدم قادراً على الوصول للمادة
  const subjectRef = db.collection("subjects").doc(String(subjectId));
  const subjectSnap = await subjectRef.get();
  if (!subjectSnap.exists) {
    throw new HttpsError("not-found", "المادة غير موجودة.");
  }
  const subject = subjectSnap.data();

  const studentRef = db.collection("students").doc(auth.uid);
  const studentSnap = await studentRef.get();
  const student = studentSnap.exists ? studentSnap.data() : {};

  if (!canAccessSubject(student, subject)) {
    throw new HttpsError("permission-denied", "لا تملك صلاحية الوصول لهذا الاختبار.");
  }

  // اقرأ الإجابات الصحيحة من collection المحمي (المفتاح المركّب أولاً ثم المفرد للتوافق)
  const compositeAnswersKey = `${String(subjectId)}:${String(lessonId)}`;
  let answersSnap = await db
    .collection("quizAnswers")
    .doc(compositeAnswersKey)
    .get();
  if (!answersSnap.exists) {
    answersSnap = await db
      .collection("quizAnswers")
      .doc(String(lessonId))
      .get();
  }
  const stored = answersSnap.exists && Array.isArray(answersSnap.data()?.answers)
    ? answersSnap.data().answers
    : [];

  if (stored.length === 0) {
    throw new HttpsError("not-found", "لا توجد إجابات معتمدة لهذا الاختبار.");
  }

  // ابنِ خريطة الإجابات الصحيحة حسب معرف السؤال
  // ملاحظة أمنية: لا نُعيد per-question isCorrect للعميل أبداً،
  // لأن ذلك يتيح استخراج الإجابات الصحيحة بتجربة متكررة.
  const keyToAnswer = (key) => normalizeAnswer(key);
  let score = 0;
  let scorableCount = 0;
  const results = stored.map((q) => {
    const submitted = answers.find((a) => String(a.questionId) === String(q.id));
    const type = q.type || "mcq";
    let isCorrect = false;

    if (type === "essay") {
      // لا يُحتسب في الدرجة — مراجعة يدوية لاحقاً
      return null;
    }

    scorableCount += 1;
    if (type === "fill") {
      const accepted = (q.correctAnswers || []).map(keyToAnswer);
      isCorrect = submitted?.text != null
        && accepted.includes(keyToAnswer(submitted.text));
    } else {
      // mcq — الافتراضي
      isCorrect = submitted?.choice != null && submitted.choice === q.correct;
    }
    if (isCorrect) score += 1;
    return { id: q.id, type, isCorrect };
  });

  const percentage = scorableCount > 0
    ? Math.round((score / scorableCount) * 100)
    : 0;

  // احفظ المحاولة في quizSubmissions للأرشيف والمراجعة اليدوية للمقالات
  // (حفظ خادمي يتجاوز قواعد العميل — لا يعتمد على صراحة العميل)
  try {
    const essayAnswers = answers
      .filter((a) => a.text != null && !a.choice)
      .map((a) => ({ questionId: a.questionId, text: a.text }));
    await db.collection("quizSubmissions").add({
      studentId: auth.uid,
      lessonId: String(lessonId),
      subjectId: String(subjectId),
      score,
      scorableCount,
      percentage,
      essayAnswers,
      submittedAt: new Date().toISOString(),
    });
  } catch (saveErr) {
    logger.warn("gradeQuiz: فشل حفظ المحاولة", { error: saveErr.message });
  }

  // ── حدّث إحصائيات الطالب خادمياً (عبر transaction ذرّية) ──
  const quizKey = `${String(subjectId)}:${String(lessonId)}`;
  await db.runTransaction(async (tx) => {
    const studentSnap = await tx.get(studentRef);
    const studentData = studentSnap.exists ? studentSnap.data() : {};

    // منع إعادة إكمال نفس الاختبار
    const completedQuizIds = studentData.completedQuizIds || [];
    if (completedQuizIds.includes(quizKey)) {
      throw new HttpsError("already-exists", "تم إكمال هذا الاختبار مسبقاً.");
    }

    // حساب XP المكتسب (نفس منطق client: percentage >= 50 → percentage * 2)
    const percentage = scorableCount > 0
      ? Math.round((score / scorableCount) * 100)
      : 0;
    const xpEarned = percentage >= 50 ? Math.round(percentage * 2) : 0;

    // تحديث حقول التقدم
    const updates = {
      completedQuizIds: FieldValue.arrayUnion(quizKey),
      completedQuizzes: FieldValue.increment(1),
      totalScore: FieldValue.increment(score),
      xp: FieldValue.increment(xpEarned),
      lastScore: `${score} / ${scorableCount}`,
    };

    // تحديث averageScore و quizResults (تحتاج قراءة البيانات الحالية)
    const currentQuizResults = studentData.quizResults || [];
    const currentPercentages = currentQuizResults.reduce((sum, r) => sum + (r.percentage || 0), 0);
    const newAverage = Math.round(
      (currentPercentages + percentage) / (currentQuizResults.length + 1)
    );
    updates.averageScore = newAverage;

    const newQuizResult = {
      quizKey,
      score,
      scorableCount,
      percentage,
      completedAt: new Date().toISOString(),
    };
    updates.quizResults = FieldValue.arrayUnion(newQuizResult);

    // تطبيق التحديثات
    tx.set(studentRef, updates, { merge: true });

    // ── التحقق من Level Up ──
    let currentXp = studentData.xp || 0;
    let currentLevel = studentData.level || 1;
    let currentNextLevelXp = studentData.nextLevelXP || 1000;

    currentXp += xpEarned;
    let leveledUp = false;
    while (currentXp >= currentNextLevelXp) {
      currentXp -= currentNextLevelXp;
      currentLevel += 1;
      currentNextLevelXp = Math.round(currentNextLevelXp * 1.5);
      leveledUp = true;
    }

    if (leveledUp) {
      tx.set(studentRef, {
        xp: currentXp,
        level: currentLevel,
        nextLevelXP: currentNextLevelXp,
      }, { merge: true });
    }
  });

  logger.info("gradeQuiz", {
    lessonId: String(lessonId),
    studentId: auth.uid,
    score,
    scorableCount,
    percentage,
  });

  return {
    score,
    scorableCount,
    percentage,
  };
});
