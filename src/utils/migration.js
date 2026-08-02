// أداة ترحيل البيانات القديمة
// تنقل روابط الفيديو والـ PDF من subjects إلى lessonMedia collection
// وتنقل إجابات الاختبارات إلى quizAnswers collection
// وتنقل أسئلة الاختبارات (بدون إجابات) إلى quizQuestions collection
import { saveLessonMedia } from "./lessonMediaRepository";
import { saveQuizAnswers } from "./quizAnswersRepository";
import { saveQuizQuestions } from "./quizQuestionsRepository";

/**
 * ترحيل بيانات المواد القديمة.
 * تفحص كل المواد وتنقل:
 * - روابط الفيديو والـ PDF من الدروس إلى lessonMedia
 * - إجابات الاختبارات إلى quizAnswers (للتصحيح الخادمي)
 * - أسئلة الاختبارات (بدون إجابات) إلى quizQuestions (للعرض)
 *
 * @param {Array} subjects - قائمة المواد الدراسية
 * @returns {Object} نتيجة الترحيل
 */
export async function migrateLegacyData(subjects) {
  const results = {
    mediaMigrated: 0,
    quizAnswersMigrated: 0,
    quizQuestionsMigrated: 0,
    errors: [],
  };

  for (const subject of subjects) {
    const units = subject.units || [];
    
    for (const unit of units) {
      const lessons = unit.lessons || [];
      
      for (const lesson of lessons) {
        // ترحيل الفيديو والـ PDF
        const hasVideo = lesson.video && lesson.video !== "#" && lesson.video !== "";
        const hasPdf = lesson.pdf && lesson.pdf !== "#" && lesson.pdf !== "";
        
        if (hasVideo || hasPdf) {
          try {
            await saveLessonMedia(subject.id, lesson.id, {
              video: hasVideo ? lesson.video : null,
              pdf: hasPdf ? lesson.pdf : null,
            });
            results.mediaMigrated++;
          } catch (error) {
            results.errors.push(`خطأ في ترحيل وسائط الدرس "${lesson.title}": ${error.message}`);
          }
        }

        // ترحيل إجابات الاختبارات (للتصحيح الخادمي)
        const quiz = lesson.quiz || [];
        if (quiz.length > 0) {
          // تحقق لو في أسئلة فيها إجابات
          const hasAnswers = quiz.some(q => q.correct !== undefined || q.correctAnswers || q.modelAnswer);
          
          if (hasAnswers) {
            try {
              // احفظ الإجابات في collection المحمي (للتصحيح الخادمي)
              await saveQuizAnswers(subject.id, lesson.id, quiz);
              results.quizAnswersMigrated++;
            } catch (error) {
              results.errors.push(`خطأ في ترحيل إجابات الدرس "${lesson.title}": ${error.message}`);
            }
          }

          // ترحيل أسئلة العرض (بدون إجابات) إلى quizQuestions
          try {
            await saveQuizQuestions(subject.id, lesson.id, { questions: quiz });
            results.quizQuestionsMigrated++;
          } catch (error) {
            results.errors.push(`خطأ في ترحيل أسئلة الدرس "${lesson.title}": ${error.message}`);
          }
        }
      }
    }
  }

  return results;
}
