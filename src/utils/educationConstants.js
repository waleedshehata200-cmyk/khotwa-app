// ثوابت المراحل والصفوف الدراسية — مشتركة بين التسجيل والبروفايل

export const stageOptions = {
  prep: {
    label: "المرحلة الإعدادية",
    grades: [
      "الصف الأول الإعدادي",
      "الصف الثاني الإعدادي",
      "الصف الثالث الإعدادي",
    ],
  },
  secondary: {
    label: "المرحلة الثانوية",
    grades: [
      "الصف الأول الثانوي",
      "الصف الثاني الثانوي",
      "الصف الثالث الثانوي",
    ],
  },
};

export function getStageFromGrade(grade) {
  if (!grade) return "secondary";
  if (grade.includes("إعدادي")) return "prep";
  return "secondary";
}
