// مولد معرفات آمن — يعمل في كل المتصفحات والسياقات
// crypto.randomUUID() غير متوفر في السياقات غير الآمنة (HTTP) والمتصفحات القديمة

export function generateId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // نتجاهل ونستخدم البديل
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
