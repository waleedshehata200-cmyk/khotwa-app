import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { auth } from "../utils/firebase";
import {
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  sendPasswordResetEmail,
} from "firebase/auth";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [resetMsg, setResetMsg] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      if (!user.emailVerified) {
        await sendEmailVerification(user);
        await signOut(auth);
        setErrorMsg(
          "بريدك الإلكتروني لسه مش مفعّل. بعتنالك رابط تفعيل جديد دلوقتي — افتحه (وشوف الـ Spam لو مش لاقيه)، وبعدين سجّل دخولك تاني."
        );
        return;
      }

      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    } catch (error) {
      console.error("خطأ في تسجيل الدخول:", error);
      setErrorMsg("خطأ في البريد الإلكتروني أو كلمة المرور.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setErrorMsg("اكتب بريدك الإلكتروني أولاً ثم اضغط نسيت كلمة المرور.");
      return;
    }
    setResetMsg("");
    setErrorMsg("");
    setIsResetting(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetMsg("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.");
    } catch (error) {
      console.error("خطأ في إعادة تعيين كلمة المرور:", error);
      setErrorMsg("تعذر إرسال رابط إعادة التعيين. تأكد من صحة البريد الإلكتروني.");
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        backgroundColor: "#f8fafc",
        direction: "rtl",
        padding: "20px",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          padding: "40px 32px",
          borderRadius: "16px",
          boxShadow:
            "0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.05)",
          width: "100%",
          maxWidth: "420px",
          boxSizing: "border-box",
          border: "1px solid #f1f5f9",
        }}
      >
        <h2
          style={{
            color: "#1e293b",
            marginBottom: "8px",
            fontSize: "26px",
            fontWeight: "700",
            textAlign: "center",
          }}
        >
          تسجيل الدخول
        </h2>
        <p
          style={{
            color: "#64748b",
            fontSize: "14px",
            marginBottom: "32px",
            textAlign: "center",
          }}
        >
          أهلاً بك في منصة خطوة التعليمية
        </p>

        <form
          onSubmit={handleLogin}
          style={{ display: "flex", flexDirection: "column", gap: "20px" }}
        >
          <div style={{ textAlign: "right" }}>
            <label
              htmlFor="login-email"
              style={{
                display: "block",
                marginBottom: "8px",
                fontSize: "14px",
                fontWeight: "500",
                color: "#334155",
              }}
            >
              البريد الإلكتروني
            </label>
            <input
              id="login-email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "14px 16px",
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
                fontSize: "15px",
                boxSizing: "border-box",
                backgroundColor: "#f8fafc",
              }}
            />
          </div>

          <div style={{ textAlign: "right" }}>
            <label
              htmlFor="login-password"
              style={{
                display: "block",
                marginBottom: "8px",
                fontSize: "14px",
                fontWeight: "500",
                color: "#334155",
              }}
            >
              كلمة المرور
            </label>
            <div style={{ position: "relative" }}>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "14px 50px 14px 16px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "15px",
                  boxSizing: "border-box",
                  backgroundColor: "#f8fafc",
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

          <div style={{ textAlign: "left" }}>
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={isResetting}
              style={{
                background: "none",
                border: "none",
                color: "#0284c7",
                fontSize: "13px",
                cursor: "pointer",
                padding: 0,
              }}
            >
              {isResetting ? "جاري الإرسال..." : "نسيت كلمة المرور؟"}
            </button>
          </div>

          {resetMsg && (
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
              {resetMsg}
            </p>
          )}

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

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: "100%",
              padding: "14px",
              backgroundColor: isSubmitting ? "#94a3b8" : "#0284c7",
              color: "#fff",
              border: "none",
              borderRadius: "10px",
              fontSize: "16px",
              cursor: isSubmitting ? "default" : "pointer",
              fontWeight: "600",
              marginTop: "10px",
              transition: "background-color 0.2s",
            }}
          >
            {isSubmitting ? "جارٍ تسجيل الدخول..." : "دخول للمنصة"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            marginTop: "24px",
            fontSize: "14px",
            color: "#64748b",
          }}
        >
          مستخدم جديد؟{" "}
          <Link
            to="/register"
            style={{
              color: "#0284c7",
              fontWeight: "600",
              textDecoration: "none",
            }}
          >
            أنشئ حساب جديد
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
          <Link
            to="/"
            style={{ color: "#64748b", textDecoration: "underline" }}
          >
            العودة للرئيسية
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
