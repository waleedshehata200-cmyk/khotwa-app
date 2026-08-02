# PROJECT_MAP.md — خريطة مشروع khotwa

خريطة المشروع والميزات. تُحدَّث مع كل تعديل رئيسي.

## المكدس التقني

- **Frontend:** React 19 + Vite 8
- **Backend:** Firebase (Auth + Firestore)
- **Routing:** react-router-dom
- **Testing:** Vitest (اختبارات unit في `src/utils/*.test.js`)
- **Linting:** Oxlint

## البنية

```
src/
├── components/
│   ├── admin/                  # تبويبات لوحة الإدارة
│   │   ├── AdminSubjectsTab.jsx    # إدارة المواد (إضافة/تعديل/حذف/بريميم)
│   │   ├── AdminUnitsTab.jsx       # وحدات ودروس (إضافة/تعديل/حذف)
│   │   ├── AdminQuizzesTab.jsx     # أسئلة الاختبارات
│   │   ├── AdminPlansTab.jsx       # خطط الاشتراك
│   │   ├── AdminRequestsTab.jsx    # طلبات الاشتراك
│   │   └── AdminManagementTab.jsx  # إدارة الأدمنز
│   └── AnalyticsTab.jsx
├── contexts/                   # سياقات React (دور الأدمن)
├── data/                       # بيانات seed (مواد، اختبارات)
├── layouts/
├── pages/                      # الصفحات (Home, Subjects, Quiz, AdminPanel...)
├── services/                   # منطق الأعمال (studentService)
├── styles/                     # ملفات CSS
└── utils/                      # طبقة Shared/Core
    ├── firebase.js             # إعداد Firebase
    ├── storage.js              # facade تصدير موحّد
    ├── subjectsRepository.js   # CRUD مواد + helpers نقية (deriveStages,
    │                           #   buildSubjectFromForm, updateSubjectInList)
    ├── lessonMediaRepository.js# روابط فيديو/PDF المحمية
    ├── quizAnswersRepository.js# إجابات الاختبارات المحمية (لتصحيح خادمي)
    ├── quizQuestionsRepository.js# أسئلة الاختبارات للعرض (بدون إجابات)
    ├── quizGrading.js          # طبقة عميل لاستدعاء gradeQuiz (Callable)
    ├── studentRepository.js    # بيانات الطالب + التقدم + صلاحيات الوصول
    ├── adminRepository.js      # إدارة الأدمنز
    ├── adminPermissions.js     # تعريف الأدوار والصلاحيات
    └── sanitizers.js           # تنقية النصوص
```

## Cloud Functions

| الدالة | الوصف |
|--------|--------|
| `gradeQuiz` | تصحيح اختبار خادمياً — يقرأ الإجابات الصحيحة من `quizAnswers` (لا تمر للعميل) ويتحقق من الوصول/البريد/الربط ثم يعيد `{score, scorableCount, percentage}` فقط ويحفظ المحاولة في `quizSubmissions` |
| `incrementStudentStats` | زيادة عدد طلاب المنصة خادمياً (يمنع تزوير العدد من العميل) |

- النشر: `npx.cmd firebase deploy --only functions`
- المتطلبات: Blaze plan (Callable v2).
- `firebase.json` يشمل `firestore.rules` + `firestore.indexes.json` صراحةً، و`hosting` يشير إلى `dist`.

## Collections في Firestore

| Collection | الوصف | الكتابة |
|------------|--------|---------|
| `subjects` | المواد الدراسية (داخلها وحدات ودروس — **بدون إجابات**) | content_admin |
| `lessonMedia` | روابط الفيديو/PDF المحمية | content_admin |
| `quizAnswers` | إجابات الاختبارات (للتصحيح الخادمي) | content_admin |
| `quizQuestions` | أسئلة الاختبارات للعرض (بدون إجابات) | content_admin (كتابة) / مسجّل (قراءة) |
| `quizSubmissions` | سجل محاولات الطلاب (من gradeQuiz خادمياً) | الطالب نفسه (قراءة) / admin |
| `students` | بيانات الطلاب | الطالب نفسه / support + superadmin |
| `admins` | قائمة الأدمنز | superadmin |
| `subscriptionPlans` | خطط الاشتراك | billing_admin |
| `subscriptionRequests` | طلبات الاشتراك | support_admin |
| `subscriptions` | سجل الاشتراكات | support/billing_admin |
| `stats` | إحصائيات المنصة | superadmin فقط (التحديث عبر `incrementStudentStats` خادمياً) |

## فهارس Firestore (firestore.indexes.json)

| Collection | الحقول | السبب |
|------------|--------|-------|
| `subscriptionRequests` | userId ASC + planId ASC + status ASC | استعلام منع الطلبات المكررة (createSubscriptionRequest) |

## PWA / SEO

- `manifest.webmanifest` — أيقونات في `public/icons/` (المسارات `/icons/icon-*.webp`)؛ يتضمن description/lang/dir/scope/categories.
- `public/sw.js` — Service Worker: network-first للملاحة (بمهلة 3 ثوانٍ)، cache-first للأصول + precache للقشرة (`/`, manifest, favicon). يُسجَّل في `main.jsx` بوضع الإنتاج فقط.
- `index.html` — canonical + og:image/twitter:image (hero-banner.jpg) بأبعاد؛ JSON-LD (EducationalOrganization)؛ تحميل غير متزامن لخطوط Google (media="print" onload)؛ iOS PWA meta.
- `public/sitemap.xml` — خريطة موقع للمحركات.
- `firebase.json` — headers: assets تُخزَّن مؤقتاً `immutable 1y`؛ صفحة HTML `no-cache` + أمان (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy).

## نظام الإشعارات (Toast)

- `src/contexts/toastContext.js` — `ToastContext` (منفصل لتجنّب Fast Refresh warning).
- `src/contexts/ToastContext.jsx` — `ToastProvider` يعرض رسائل منبثقة أعلى الشاشة.
- `src/contexts/useToast.js` — hook `useToast()` يرجع `showToast(message, type?, duration?)`.
- `type`: success (أخضر) / error (أحمر) / info (أزرق). أُدمج في `main.jsx` ويستبدل `alert()` في صفحات الطلاب (Quiz, Lesson, Profile, Subscription, Navbar).

## تجربة المستخدم (UX)

- `src/components/ScrollToTop.jsx` — يعيد التمرير لأعلى عند كل تنقّل (مُدمج في `App.jsx`).

## الميزات (Feature Matrix)

| الميزة | الحالة | الملفات |
|--------|--------|---------|
| إضافة مادة | ✅ | AdminSubjectsTab + subjectsRepository |
| **تعديل مادة** (اسم/أيقونة/وصف/صفوف/حالة/وصول) | ✅ | AdminSubjectsTab (startEditSubject) |
| حذف مادة | ✅ | AdminSubjectsTab |
| التحكم بريميم/مجاني | ✅ | AdminSubjectsTab (toggle + حقل الوصول) |
| إضافة/حذف وحدة | ✅ | AdminUnitsTab |
| إضافة/تعديل/حذف درس | ✅ | AdminUnitsTab |
| تنظيف درس (lessonMedia + quizAnswers + quizQuestions) عند حذفه | ✅ | AdminUnitsTab |
| **اختبارات محمية** (أسئلة بلا إجابات للعرض + تصحيح خادمي gradeQuiz) | ✅ | quizQuestionsRepository + quizGrading + functions/index.js |
| **تجريد subjects من الإجابات** + نسخ احتياطي إلى quizAnswers | ✅ | subjectsRepository (stripQuizAnswersFromSubject) |
| أسئلة الاختبارات | ✅ | AdminQuizzesTab |
| خطط الاشتراك | ✅ | AdminPlansTab |
| طلبات الاشتراك | ✅ | AdminRequestsTab |
| إدارة الأدمنز | ✅ | AdminManagementTab |

## اختبارات

```bash
npx vitest run          # كل الاختبارات
npx oxlint              # فحص الكود
```

الاختبارات الحالية (46 اختباراً في 5 ملفات):
- `studentRepository.test.js` — الاشتراك والوصول للمواد + فتح الإنجازات (studySevenDays/unitComplete/subjectMaster)
- `subjectsRepository.test.js` — بناء/تعديل المادة واشتقاق المراحل وتجريد الإجابات
- `quizQuestionsRepository.test.js` — تجريد إجابات أسئلة الاختبارات (بدون تعديل في المكان)
- `contentKeys.test.js` — المفاتيح المركّبة `subjectId:lessonId` في lessonMedia/quizAnswers/quizQuestions
- `studentService.test.js` — تحديث سلسلة المواظبة (studyStreak)

## ملاحظات

- المصدر الوحيد للحقيقة هو Firestore؛ localStorage cache للقراءة فقط.
- الفصل بين حذف الدرس: يُحذف من `subjects` (state) + `lessonMedia` + `quizAnswers` + `quizQuestions`.
- **أمن الاختبارات:** الأسئلة تُعرض من `quizQuestions` (بدون `correct`/`correctAnswers`/`modelAnswer`)؛ التصحيح خادمياً عبر `gradeQuiz` الذي يقرأ `quizAnswers` — الإجابات لا تصل للعميل أبداً. كما أن `subjects` تُجرد من الإجابات عند الحفظ في Firestore (via `stripQuizAnswersFromSubject` في subjectsRepository) مع نسخ احتياطي تلقائي للإجابات إلى `quizAnswers`. لوحة الأدمن تعيد دمج الإجابات من `quizAnswers` عند إعادة حفظ الأسئلة.
- **الاشتراك:** `expiresAt` يُخزّن كـ Firestore Timestamp ويُقارن بـ `request.time` في القواعد؛ `planPrice` يُتحقق منه خادمياً في rules.
- `oxlint` نظيف تماماً (0 warnings / 0 errors) — أُزيلت كل الاستيرادات غير المستخدمة وتم فصل `useAdminRole`/`adminRoleContext` من `AdminRoleContext.jsx` (لإصلاح Fast Refresh).
- **ترميز الملفات:** جميع ملفات المشروع يجب أن تُحفظ UTF-8 بدون BOM وبعربية سليمة (بايتات 0xD8/0xD9). حُدِّثت سابقاً ملفات (Quiz, Lesson, Profile, Subscription, Navbar) أُصلحت من تشويه مزدوج (UTF-8 أُعيد ترميزه كـ Windows-1252) — عند فتح أي ملف عربي، تحقق من عدم وجود نمط `Ø/Ù` (مؤشر تشويه) ولا تستخدم أدوات كتابة قد تُعيد ترميز الملفات.
- **الإشعارات:** نظام Toast (useToast) يستبدل `alert()` في كل الصفحات وتبويبات الأدمن (AdminSubjectsTab, AdminUnitsTab, AdminQuizzesTab, AdminPlansTab, AdminRequestsTab). `window.confirm` بقي عمداً لعمليات الحذف المؤكدة فقط.
- **a11y في Quiz:** عناصر الاختيار (mcq) تستخدم role="radio" + aria-checked داخل radiogroup، والمدخلات مرسومة بـ label/aria-label.
- **تفعيل الاشتراك:** يدوي عبر AdminRequestsTab (الدفع يتم خارجياً InstaPay/واتساب ثم يؤكد الأدمن) — لا توجد بوابة دفع متكاملة، لذا لا يوجد تفعيل تلقائي.
- **أمن الإحصائيات:** `stats` تُقرأ من الجميع لكن الكتابة محصورة بالأدمن؛ زيادة عدد الطلاب تتم عبر `incrementStudentStats` (Cloud Function) لمنع التزوير.
- **حدود XP في rules:** الزيادة القصوى 250 لكل عملية والمستوى +3 — أشدّ من السابق (500/+5).
- **منع إنقاص التقدم:** `progressNotDecreased` في rules تمنع الطالب من إنقاص `completedLessons`/`completedQuizzes`/`totalScore`/`xp` (يمنع إعادة تصيد XP بمسح السجل).
- **manifest:** الأيقونات في `public/icons/` والـ manifest يشير إلى `/icons/icon-*.webp`.
- **Lessons.css:** كانت فارغة وكانت `className="page"` في Lesson.jsx بدون CSS — أُضيفت الأنماط والاستيراد.
- **منع تزوير إحصائية الطلاب:** `incrementStudentStats` تعلّم الطالب بـ `statsIncremented` (حقل محمي في rules) لرفض إعادة الاستدعاء — الحلقة مغلقة.
- **أمن إنشاء الطلاب (rules):** `students` create تمنع حقول `subscription`/`isAdmin`/`statsIncremented` — لا يستطيع طالب جديد تفعيل اشتراك لنفسه.
- **حقول الطالب المحمية (rules):** `protectedFieldsUnchanged(field)` تطبَّق على الحقول الثلاثة — لا إضافة/حذف/تعديل دون موافقة خادمية.
- **quizQuestions محمية (rules):** قراءة أسئلة المواد المميزة تتطلب اشتراكاً نشطاً + مطابقة المرحلة (مثل lessonMedia).
- **delete الطلاب:** للـ superadmin فقط (read/update للـ support + superadmin).
- **gradeQuiz (functions):** يتحقق `email_verified` + حد 200 إجابة + يربط `lessonId` بـ `subjectId` (من `quizQuestions`) + يحفظ المحاولة في `quizSubmissions` + لا يُرجع per-question `isCorrect` أبداً + يقرأ بالمفتاح المركّب ثم القديم.
- **المفاتيح المركّبة:** `lessonMedia`/`quizAnswers`/`quizQuestions` تُخزَّن بـ `subjectId:lessonId` لمنع تصادم معرفات الدروس بين المواد؛ قراءة بفولباك للمفتاح القديم.
- **تجديد الاشتراك:** `processSubscriptionRequest` يمدّد المدة فوق الانتهاء الحالي لو الاشتراك نشط (بدل الاستبدال).
- **الإنجازات:** `checkAchievements` تفتح كل الإنجازات التسعة (studySevenDays عبر `studyStreak` + unitComplete + subjectMaster من شجرة المواد).
- **صفحات إضافية:** `NotFound.jsx` (404)؛ ErrorBoundary موجودة أصلاً (500).
- **Dead files:** حُذفت `App.css`, `Login.css`, `Admin.css`, `src/data/quizzesData.js`, `src/data/studentData.js`, محتوى `src/assets` (أصول Vite/React غير مستخدمة).
- **تحسينات UI/UX:** `.lesson-btn` أُضيفت؛ media queries للجوال في SubjectDetails/Lessons/Dashboard؛ `<a>` داخل زر PDF في Lesson (لا `<button>` متداخلاً)؛ htmlFor/id لجميع حقول Login/Register/الأدمن/Profile؛ رابط "العودة للرئيسية" في Login/Register؛ redirect محفوظ من ProtectedRoute إلى /login.
- **أداء:** أُزيل AOS (غير مستخدم) + حزمة `aos`؛ hero image بأبعاد/fetchpriority؛ تحميل خطوط غير متزامن؛ loadRequests في AdminRequestsTab بمقدار PAGE_SIZE ثابت.
- **AdminPanel:** useEffect يحفظ المواد المتغيرة فقط (مقارنة JSON.stringify) بدل كل المواد عند كل تعديل.

## خطوات النشر المتبقية (لم تتم — بانتظار موافقة المستخدم)

1. `npx.cmd firebase deploy --only firestore:rules,firestore:indexes` — نشر قواعد الأمان + الفهرس المركب.
2. `npx.cmd firebase deploy --only functions` — نشر `gradeQuiz` + `incrementStudentStats` (يتطلب Blaze plan).
3. `npx.cmd firebase deploy --only hosting` — نشر آخر بناء (`dist`).
4. بعد النشر: إنشاء مستند `stats/platform` يدوياً (مثل `{ studentCount: N }`).
5. تسجيل أدمن أول يدوياً في `admins/{uid}` لدور `superadmin` (قبل ذلك لا أحد يستطيع كتابة المحتوى).
