import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
} from "firebase/auth";

import { auth } from "../utils/firebase";
import {
  getDefaultStudentData,
  saveStudentData,
  incrementStudentCount,
} from "../utils/storage";
import { stageOptions } from "../utils/educationConstants";

function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [stage, setStage] = useState("secondary");
  const [grade, setGrade] = useState(stageOptions.secondary.grades[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function handleRegister(event) {
    event.preventDefault();

    if (password !== confirmPassword) {
      setErrorMsg("كلمة المرور غير متطابقة. تأكد من كتابة نفس كلمة المرور في الحقلين.");
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const studentData = {
        ...getDefaultStudentData(),
        name: name.trim(),
        email,
        stage,
        grade,
      };

      await saveStudentData(studentData);
      await incrementStudentCount();

      await sendEmailVerification(userCredential.user);
      await signOut(auth);

      setSuccessMsg(
        "تم إنشاء الحساب بنجاح! بعتنالك رابط تفعيل على بريدك الإلكتروني — افتحه (وشوف الـ Spam لو مش لاقيه) وفعّل حسابك، وبعدها سجّل دخولك."
      );

      setTimeout(() => navigate("/login", { replace: true }), 2000);
    } catch (error) {
      console.error("خطأ أثناء إنشاء الحساب:", error);
      setErrorMsg(
        "تعذر إنشاء الحساب. تأكد من صحة البريد الإلكتروني وقوة كلمة المرور."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
        background: "#f8fafc",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "40px 32px",
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "16px",
          boxShadow: "0 10px 25px rgba(15, 23, 42, 0.08)",
        }}
      >
        <h1
          style={{
            margin: "0 0 8px",
            color: "#1e293b",
            textAlign: "center",
            fontSize: "26px",
          }}
        >
          إنشاء حساب جديد
        </h1>

        <p
          style={{
            margin: "0 0 30px",
            color: "#64748b",
            textAlign: "center",
          }}
        >
          انضم إلى منصة خطوة وابدأ رحلتك التعليمية.
        </p>

        <form
          onSubmit={handleRegister}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          <div>
            <label
              htmlFor="name"
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#334155",
                fontWeight: "600",
              }}
            >
              اسم الطالب
            </label>

            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="اكتب اسمك الكامل"
              required
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "13px",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                fontSize: "15px",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="email"
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#334155",
                fontWeight: "600",
              }}
            >
              البريد الإلكتروني
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              required
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "13px",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                fontSize: "15px",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#334155",
                fontWeight: "600",
              }}
            >
              كلمة المرور
            </label>

            <div style={{ position: "relative" }}>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="ثمانية أحرف على الأقل"
                minLength="8"
                required
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "13px 50px 13px 13px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "10px",
                  fontSize: "15px",
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "#64748b",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer",
                  padding: "6px 8px",
                  borderRadius: "6px",
                }}
              >
                {showPassword ? "إخفاء" : "إظهار"}
              </button>
            </div>
          </div>

          {/* تأكيد كلمة المرور */}
          <div>
            <label
              htmlFor="confirmPassword"
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#334155",
                fontWeight: "600",
              }}
            >
              تأكيد كلمة المرور
            </label>

            <div style={{ position: "relative" }}>
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="أعد كتابة كلمة المرور"
                minLength="8"
                required
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "13px 50px 13px 13px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "10px",
                  fontSize: "15px",
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "#64748b",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer",
                  padding: "6px 8px",
                  borderRadius: "6px",
                }}
              >
                {showConfirmPassword ? "إخفاء" : "إظهار"}
              </button>
            </div>
          </div>

          {/* المرحلة والصف الدراسي */}
          <div>
            <label
              htmlFor="stage"
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#334155",
                fontWeight: "600",
              }}
            >
              المرحلة الدراسية
            </label>

            <select
              id="stage"
              value={stage}
              onChange={(event) => {
                const newStage = event.target.value;
                setStage(newStage);
                setGrade(stageOptions[newStage].grades[0]);
              }}
              required
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "13px",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                fontSize: "15px",
                background: "#fff",
                color: "#334155",
              }}
            >
              <option value="prep">المرحلة الإعدادية</option>
              <option value="secondary">المرحلة الثانوية</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="grade"
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#334155",
                fontWeight: "600",
              }}
            >
              الصف الدراسي
            </label>

            <select
              id="grade"
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
              required
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "13px",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                fontSize: "15px",
                background: "#fff",
                color: "#334155",
              }}
            >
              {stageOptions[stage].grades.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          {errorMsg && (
            <p
              style={{
                color: "#ef4444",
                fontSize: "14px",
                textAlign: "center",
                background: "#fef2f2",
                padding: "10px",
                borderRadius: "8px",
              }}
            >
              {errorMsg}
            </p>
          )}

          {successMsg && (
            <p
              style={{
                color: "#16a34a",
                fontSize: "14px",
                textAlign: "center",
                background: "#f0fdf4",
                padding: "10px",
                borderRadius: "8px",
              }}
            >
              {successMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: "14px",
              border: "none",
              borderRadius: "10px",
              background: isSubmitting ? "#94a3b8" : "#16a34a",
              color: "#fff",
              fontSize: "16px",
              fontWeight: "bold",
              cursor: isSubmitting ? "default" : "pointer",
              marginTop: "8px",
            }}
          >
            {isSubmitting
              ? "جارٍ إنشاء الحساب..."
              : "إنشاء الحساب"}
          </button>
        </form>

        <p style={{
          textAlign: "center",
          marginTop: "24px",
          fontSize: "14px",
          color: "#64748b",
        }}>
          عندك حساب بالفعل؟{" "}
          <Link to="/login" style={{
            color: "#0284c7",
            fontWeight: "600",
            textDecoration: "none",
          }}>
            سجّل دخولك
          </Link>
        </p>
        <p
          style={{
            textAlign: "center",
            marginTop: "12px",
            fontSize: "13px",
            color: "#94a3b8",
          }}
        >
          <Link to="/" style={{ color: "#64748b", textDecoration: "underline" }}>
            العودة للرئيسية
          </Link>
        </p>
      </section>
    </main>
  );
}

export default Register;