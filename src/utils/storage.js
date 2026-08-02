// storage.js — نقطة تصدير موحدة
// كل المنطق مقسّم في ملفات متخصصة، وهذا الملف يعيد التصدير فقط.

export {
  STUDENT_STORAGE_KEY,
  getDefaultStudentData,
  normalizeStudentData,
  getStudentData,
  saveStudentData,
  checkAchievements,
  isSubscriptionActive,
  canAccessSubject,
} from "./studentRepository.js";

export {
  PLATFORM_SUBJECTS_STORAGE_KEY,
  getPlatformSubjects,
  savePlatformSubjects,
  resetPlatformSubjects,
  fetchPlatformSubjects,
  invalidateSubjectsCache,
  saveSubjectToPlatform,
  deleteSubjectFromPlatform,
  deriveStages,
  buildSubjectFromForm,
  updateSubjectInList,
} from "./subjectsRepository.js";

export { sanitizeHTML } from "./sanitizers.js";

export {
  fetchLessonMedia,
  saveLessonMedia,
  deleteLessonMedia,
} from "./lessonMediaRepository.js";

export {
  fetchQuizAnswers,
  saveQuizAnswers,
  deleteQuizAnswers,
} from "./quizAnswersRepository.js";

export {
  stripQuizAnswers,
  fetchQuizQuestions,
  saveQuizQuestions,
  deleteQuizQuestions,
} from "./quizQuestionsRepository.js";

export {
  fetchSubscriptionPlans,
  fetchPlanById,
  saveSubscriptionPlans,
} from "./plansRepository.js";

export {
  fetchPlatformStats,
  incrementStudentCount,
} from "./statsRepository.js";

export {
  createSubscriptionRequest,
  fetchMySubscriptionRequests,
  fetchAllSubscriptionRequests as fetchSubscriptionRequests,
  processSubscriptionRequest,
} from "./subscriptionRequestsRepository.js";

export {
  fetchAdmins,
  setAdminRole,
  removeAdmin,
} from "./adminRepository.js";
