import {
  checkAchievements,
  getStudentData,
  saveStudentData,
} from "../utils/storage";

const LESSON_XP = 50;

export async function getStudent() {
  return getStudentData();
}

export async function updateStudent(student) {
  return saveStudentData(student);
}

export function addXP(student, amount) {
  let leveledUp = false;

  student.xp += amount;

  while (student.xp >= student.nextLevelXP) {
    student.xp -= student.nextLevelXP;
    student.level += 1;
    student.nextLevelXP = Math.round(student.nextLevelXP * 1.5);
    leveledUp = true;
  }

  return {
    student,
    leveledUp,
  };
}

export async function completeLesson(subjectId, lessonId) {
  const student = await getStudent();

  const lessonKey = `${subjectId}:${lessonId}`;

  if (student.completedLessonIds.includes(lessonKey)) {
    return {
      student,
      alreadyCompleted: true,
      xpEarned: 0,
      leveledUp: false,
    };
  }

  student.completedLessonIds.push(lessonKey);
  student.completedLessons = student.completedLessonIds.length;

  const { leveledUp } = addXP(student, LESSON_XP);

  checkAchievements(student);

  const savedStudent = await updateStudent(student);

  return {
    student: savedStudent,
    alreadyCompleted: false,
    xpEarned: LESSON_XP,
    leveledUp,
  };
}

export async function completeQuiz(
  quizKey,
  finalScore,
  totalQuestions
) {
  const student = await getStudent();

  if (student.completedQuizIds.includes(quizKey)) {
    return {
      student,
      alreadyCompleted: true,
      xpEarned: 0,
      leveledUp: false,
    };
  }

  const percentage = totalQuestions
    ? Math.round((finalScore / totalQuestions) * 100)
    : 0;

  const xpEarned = percentage >= 50 ? Math.round(percentage * 2) : 0;

  student.completedQuizIds.push(quizKey);
  student.completedQuizzes = student.completedQuizIds.length;

  student.totalScore += finalScore;
  student.lastScore = `${finalScore} / ${totalQuestions}`;

  const previousPercentages = student.quizResults.reduce(
    (sum, result) => sum + result.percentage,
    0
  );

  student.averageScore = Math.round(
    (previousPercentages + percentage) /
      (student.quizResults.length + 1)
  );

  student.quizResults.push({
    quizKey,
    score: finalScore,
    totalQuestions,
    percentage,
    completedAt: new Date().toISOString(),
  });

  const { leveledUp } = addXP(student, xpEarned);

  checkAchievements(student);

  const savedStudent = await updateStudent(student);

  return {
    student: savedStudent,
    alreadyCompleted: false,
    xpEarned,
    leveledUp,
  };
}