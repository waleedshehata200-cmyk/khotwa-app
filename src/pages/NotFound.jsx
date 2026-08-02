import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "16px",
        backgroundColor: "#f8fafc",
        padding: "20px",
        textAlign: "center",
      }}
    >
      <h1 style={{ fontSize: "64px", margin: 0, color: "#2563eb" }}>404</h1>
      <p style={{ fontSize: "18px", color: "#334155", margin: 0 }}>
        الصفحة التي تبحث عنها غير موجودة.
      </p>
      <p style={{ color: "#64748b", margin: 0 }}>
        ربما تم نقلها أو حذفها، أو أن الرابط غير صحيح.
      </p>
      <Link
        to="/"
        style={{
          marginTop: "8px",
          padding: "10px 24px",
          borderRadius: "8px",
          background: "#2563eb",
          color: "#fff",
          fontWeight: "bold",
          textDecoration: "none",
        }}
      >
        العودة للرئيسية
      </Link>
    </main>
  );
}
