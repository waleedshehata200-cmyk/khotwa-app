# خطوة — منصة تعليمية

منصة تعليمية عربية لطلاب المرحلة الإعدادية والثانوية. تقدم دروس فيديو، مذكرات PDF، واختبارات تفاعلية مع نظام اشتراكات ومستويات.

## التقنيات

- **Frontend:** React 19 + Vite 8
- **Backend:** Firebase (Auth + Firestore)
- **Routing:** react-router-dom
- **Linting:** Oxlint

## بنية المشروع

```
src/
├── components/          # مكونات مشتركة (Navbar, Hero, Footer...)
│   └── admin/           # تبويبات لوحة الإدارة (مفصّلة)
├── data/                # بيانات أولية (seed)
├── layouts/             # تخطيطات الصفحات
├── pages/               # صفحات التطبيق (Home, Dashboard, Quiz...)
├── services/            # منطق الأعمال (studentService)
├── styles/              # ملفات CSS لكل صفحة
└── utils/
    ├── firebase.js              # إعداد Firebase
    ├── storage.js               # واجهة تصدير موحدة (facade)
    ├── studentRepository.js     # بيانات الطالب + التقدم
    ├── subjectsRepository.js    # المواد الدراسية + cache
    ├── plansRepository.js       # خطط الاشتراك
    ├── statsRepository.js       # إحصائيات المنصة
    ├── subscriptionRequestsRepository.js  # طلبات الاشتراك
    └── sanitizers.js            # تنقية النصوص من HTML
```

## إعداد البيئة

### 1. استنساخ المشروع

```bash
git clone <repo-url>
cd khotwa
npm install
```

### 2. إعداد Firebase

1. أنشئ مشروع على [Firebase Console](https://console.firebase.google.com)
2. فعّل **Authentication** → Email/Password
3. فعّل **Firestore Database**
4. انسخ بيانات المشروع

### 3. متغيرات البيئة

انسخ `.env.example` إلى `.env` واملأ القيم:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. تهيئة Firestore

#### إنشاء مستند الأدمن

في Firestore Console، أنشئ collection باسم `admins` وأضف document للمدير العام:
- **Document ID:** uid المستخدم الأدمن (من Firebase Authentication)
- **الحقل:**
  - `role`: `"superadmin"`

> **ملاحظة:** الأدمنز القداما اللي مالهمش حقل `role` يُعتبروا تلقائياً مديرين عامين.

#### إنشاء مستند الإحصائيات

في Firestore Console، أنشئ collection باسم `stats` وأضف document:
- **Document ID:** `platform`
- **الحقول:**
  - `studentCount`: `0`

#### نشر قواعد الأمان

```bash
# أو انسخ محتوى firestore.rules يدوياً في Firebase Console → Rules
firebase deploy --only firestore:rules
```

### 5. تهيئة المحتوى

عند أول دخول للأدمن، سيتم رفع المواد الأولية تلقائياً من `src/data/subjectsData.js`.

## أدوار المستخدمين

| الدور | الصلاحيات |
|-------|-----------|
| **طالب** | قراءة بياناته، كتابة تقدمه (XP/level محدود)، إنشاء طلبات اشتراك |
| **مدير عام** (`superadmin`) | كل شيء + إدارة الأدمنز |
| **مسؤول محتوى** (`content_admin`) | المواد، الوحدات، الدروس، الاختبارات |
| **مسؤول دعم** (`support_admin`) | طلبات الاشتراك، الإحصائيات |
| **مسؤول اشتراكات** (`billing_admin`) | خطط الاشتراك |

### إدارة الأدمنز

من تبويب **إدارة الأدمنز** في لوحة الإدارة، المدير العام يقدر:
- يضيف أدمن جديد باستخدام `UID` من Firebase Auth ودور محدد
- يشوف قائمة الأدمنز الحاليين
- يزيل صلاحية أي أدمن

### Collections في Firestore

| Collection | الوصف | الصلاحيات |
|------------|--------|-----------|
| `students` | بيانات الطلاب | الطالب يقرأ/يكتب بياناته، أي أدمن يقرأ/يكتب الكل |
| `admins` | قائمة الأدمنز | المدير العام يقرأ/يكتب، كل أدمن يقرأ نفسه |
| `subjects` | المواد الدراسية | الكل يقرأ، مسؤول المحتوى يكتب |
| `subscriptionPlans` | خطط الاشتراك | الكل يقرأ، مسؤول الاشتراكات يكتب |
| `subscriptionRequests` | طلبات الاشتراك | الطالب ينشئ ويقرأ طلباته، مسؤول الدعم يعالج |
| `stats` | إحصائيات المنصة | الكل يقرأ، أي مستخدم ينشئ/يزيد |
| `subscriptions` | سجل الاشتراكات | الطالب يقرأ سجله، مسؤول الدعم أو الاشتراكات يكتب |

## تدفق الاشتراك

1. الطالب يختار باقة من صفحة `/subscription`
2. يُنشأ طلب في `subscriptionRequests` بحالة `pending`
3. الأدمن يرى الطلب في لوحة الإدارة → تبويب "طلبات الاشتراك"
4. الأدمن يضغط "تفعيل" → يُفعّل الاشتراك للطالب بالمدة المناسبة:
   - شهرية: 30 يوم
   - ربع سنوية: 90 يوم
   - سنوية: 365 يوم
5. الموافقة تتم بـ `runTransaction` لضمان أن الكتابتين تحدثان معاً

## أوامر التشغيل

```bash
# تطوير
npm run dev

# بناء للإنتاج
npm run build

# معاينة البناء
npx vite preview

# فحص الكود
npm run lint
```

## الحماية

- **حقول محمية:** `subscription`, `isAdmin` — الطالب لا يستطيع تعديلها
- **XP/level:** مسموح للزيادة فقط، بحد أقصى 500 XP و +5 مستويات لكل عملية
- **الاشتراك:** يُدار فقط من الأدمن عبر طلبات مُراجعة
- **الإحصائيات:** عداد الطلاب يزيد بمقدار 1 فقط لكل عملية

## ملاحظات مهمة

- `src/data/subjectsData.js` و `src/data/quizzesData.js` هي بيانات seed فقط
- `localStorage` يعمل كـ cache للقراءة، والمصدر الحقيقي هو Firestore
- نظام الدفع حالياً قائم على الثقة (طلب + موافقة يدوية)
- تصحيح الاختبارات يتم في المتصفح (مقبول كمرحلة أولى)
