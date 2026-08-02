import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import subjectsData from "../data/subjectsData";
import { fetchPlatformSubjects, fetchLessonMedia } from "../utils/storage";
import {
  completeLesson,
  getStudent,
} from "../services/studentService";
import { canAccessSubject } from "../utils/studentRepository";
import { useToast } from "../contexts/useToast.js";
import "../styles/Lessons.css";

function getYouTubeEmbedUrl(url) {
  if (!url) {
    return null;
  }

  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("youtu.be")) {
      const videoId = parsed.pathname.replace("/", "");
      return videoId
        ? `https://www.youtube.com/embed/${videoId}`
        : null;
    }

    if (parsed.hostname.includes("youtube.com")) {
      const videoId = parsed.searchParams.get("v");
      return videoId
        ? `https://www.youtube.com/embed/${videoId}`
        : null;
    }
  } catch {
    return null;
  }

  return null;
}

function Lesson() {
  const { subjectId, lessonId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();

  const [loading, setLoading] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [subjects, setSubjects] = useState(subjectsData);
  const [student, setStudent] = useState(null);
  const [lessonMedia, setLessonMedia] = useState(null);

  useEffect(() => {
    fetchPlatformSubjects(subjectsData).then(setSubjects);
  }, []);

  const subject = useMemo(() => {
    return subjects.find(
      (item) => String(item.id) === String(subjectId)
    );
  }, [subjects, subjectId]);

  const lesson = useMemo(() => {
    if (!subject) return null;
    for (const unit of subject.units || []) {
      const found = (unit.lessons || []).find(
        (item) => String(item.id) === String(lessonId)
      );
      if (found) return found;
    }
    return null;
  }, [subject, lessonId]);

  useEffect(() => {
    async function loadCompletionState() {
      try {
        const studentData = await getStudent();

        setStudent(studentData);

        setIsCompleted(
          studentData.completedLessonIds.includes(
            `${subjectId}:${lessonId}`
          )
        );

        // حمّل المحتوى المحمي (فيديو + PDF)
        // - المواد المجانية: أي طالب مسجل يقدر يحمّل
        // - المواد المميزة: بس المشترك اللي مرحلته بتطابق المادة
        if (canAccessSubject(studentData, subject)) {
          const media = await fetchLessonMedia(subjectId, lessonId);
          setLessonMedia(media);
        }
      } catch (error) {
        console.error("تعذر تحميل حالة الدرس:", error);
      } finally {
        setLoading(false);
      }
    }

    loadCompletionState();
  }, [subjectId, lessonId, subject]);

  if (!subject) {
    return <h2 className="page">المادة غير موجودة.</h2>;
  }

  if (!lesson) {
    return <h2 className="page">الدرس غير موجود.</h2>;
  }

  if (loading) {
    return (
      <div
        style={{
          textAlign: "center",
          padding: "50px",
        }}
      >
        جارٍ تحميل الدرس...
      </div>
    );
  }

  const isPremiumLocked = !canAccessSubject(student, subject);

  if (isPremiumLocked) {
    return (
      <main
        className="page"
        dir="rtl"
        style={{
          padding: "20px",
          maxWidth: "700px",
          margin: "auto",
          textAlign: "center",
        }}
      >
        <div
          style={{
            background: "#fff7ed",
            border: "1px solid #fed7aa",
            borderRadius: "12px",
            padding: "30px",
          }}
        >
          <h2 style={{ color: "#c2410c" }}>
            🔒 هذا الدرس يتطلب اشتراكًا
          </h2>
          <p style={{ color: "#7c2d12" }}>
            اشترك في الباقة المناسبة للوصول إلى هذا الدرس وكل محتوى المنصة.
          </p>
          <button
            type="button"
            onClick={() => navigate("/subscription")}
            style={{
              marginTop: "15px",
              padding: "10px 20px",
              background: "#2563eb",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            تصفح الباقات
          </button>
          <button
            type="button"
            onClick={() => navigate(`/subject/${subjectId}`)}
            style={{
              marginTop: "10px",
              padding: "10px 20px",
              background: "#f1f5f9",
              color: "#334155",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              display: "block",
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            الرجوع للمادة
          </button>
        </div>
      </main>
    );
  }

  async function handleCompleteLesson() {
    try {
      const result = await completeLesson(
        subjectId,
        lessonId
      );

      setIsCompleted(true);

      if (result.alreadyCompleted) {
        showToast("هذا الدرس مُسجّل كمكتمل بالفعل.", "info");
        return;
      }

      let message =
        `أحسنت! حصلت على ${result.xpEarned} XP. ` +
        `المستوى الحالي: ${result.student.level}`;

      if (result.leveledUp) {
        message += " — مبروك، ارتقيت إلى مستوى جديد!";
      }

      showToast(message, "success", 4000);
    } catch (error) {
      console.error("تعذر حفظ تقدم الدرس:", error);
      showToast("حدث خطأ أثناء حفظ تقدمك. حاول مرة أخرى.", "error");
    }
  }

  const videoUrl = lessonMedia?.video || null;
  const videoAvailable = videoUrl && videoUrl !== "#";

  const youtubeEmbedUrl = videoAvailable
    ? getYouTubeEmbedUrl(videoUrl)
    : null;

  const pdfLink =
    lessonMedia?.pdf && lessonMedia.pdf !== "#"
      ? lessonMedia.pdf
      : null;

  return (
    <main
      className="page"
      dir="rtl"
      style={{
        padding: "20px",
        maxWidth: "900px",
        margin: "auto",
      }}
    >
      <p
        style={{
          color: "#2563eb",
          fontWeight: "bold",
        }}
      >
        {subject.icon} {subject.name}
      </p>

      <h1>{lesson.title}</h1>

      <p>مدة الدرس: {lesson.duration}</p>

      <div
        style={{
          marginTop: "30px",
          borderRadius: "15px",
          overflow: "hidden",
          boxShadow: "0 5px 15px rgba(0,0,0,.1)",
          background: "#f8fafc",
        }}
      >
        {videoAvailable ? (
          youtubeEmbedUrl ? (
            <iframe
              src={youtubeEmbedUrl}
              title={lesson.title}
              width="100%"
              height="450"
              style={{ display: "block", border: "none" }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              controls
              width="100%"
              height="450"
              style={{ display: "block" }}
            >
              <source src={videoUrl} type="video/mp4" />
              متصفحك لا يدعم تشغيل الفيديو.
            </video>
          )
        ) : (
          <div
            style={{
              minHeight: "280px",
              display: "grid",
              placeItems: "center",
              padding: "20px",
              color: "#64748b",
            }}
          >
            فيديو هذا الدرس قيد الإضافة.
          </div>
        )}
      </div>

      <div
        style={{
          marginTop: "30px",
          display: "flex",
          gap: "15px",
          flexWrap: "wrap",
        }}
      >
        {pdfLink && (
          <a
            href={pdfLink}
            download
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: "10px 20px",
              background: "#2563eb",
              color: "#fff",
              borderRadius: "8px",
              textDecoration: "none",
              display: "inline-block",
            }}
          >
            تحميل ملف PDF
          </a>
        )}

        <button
          type="button"
          onClick={handleCompleteLesson}
          disabled={isCompleted}
          style={{
            padding: "10px 20px",
            background: isCompleted ? "#16a34a" : "#f59e0b",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: isCompleted ? "default" : "pointer",
            fontWeight: "bold",
          }}
        >
          {isCompleted
            ? "تم إكمال الدرس"
            : "إنهاء الدرس"}
        </button>

        <button
          type="button"
          onClick={() =>
            navigate(
              `/subject/${subjectId}/lesson/${lessonId}/quiz`
            )
          }
          style={{
            padding: "10px 20px",
            background: "#0891b2",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          ابدأ الاختبار
        </button>
      </div>
    </main>
  );
}

export default Lesson;