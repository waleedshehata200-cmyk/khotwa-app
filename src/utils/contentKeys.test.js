// اختبارات مفاتيح المحتوى المركّبة (يمنع تداخل معرفات الدروس بين المواد)
import { describe, it, expect } from "vitest";

import { lessonMediaKey } from "./lessonMediaRepository";
import { quizAnswersKey } from "./quizAnswersRepository";
import { quizQuestionsKey } from "./quizQuestionsRepository";

describe("content keys المركّبة", () => {
  it("lessonMediaKey يبني مفتاحاً مركّباً subjectId:lessonId", () => {
    expect(lessonMediaKey(1, 1)).toBe("1:1");
    expect(lessonMediaKey("physics", 3)).toBe("physics:3");
  });

  it("quizAnswersKey يبني مفتاحاً مركّباً", () => {
    expect(quizAnswersKey(2, 1)).toBe("2:1");
  });

  it("quizQuestionsKey يبني مفتاحاً مركّباً", () => {
    expect(quizQuestionsKey(2, 1)).toBe("2:1");
  });

  it("مفاتيح مواد مختلفة لا تتطابق رغم تساوي رقم الدرس", () => {
    expect(lessonMediaKey(1, 1)).not.toBe(lessonMediaKey(2, 1));
    expect(quizAnswersKey(1, 5)).not.toBe(quizAnswersKey(2, 5));
    expect(quizQuestionsKey(1, 5)).not.toBe(quizQuestionsKey(2, 5));
  });

  it("يتعامل مع أنواع مختلفة من المعرفات", () => {
    expect(lessonMediaKey("sub-1", "lesson-9")).toBe("sub-1:lesson-9");
    expect(lessonMediaKey(0, 0)).toBe("0:0");
  });
});
