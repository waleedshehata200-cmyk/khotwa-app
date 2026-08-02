import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          dir="rtl"
          style={{
            minHeight: "60vh",
            display: "grid",
            placeItems: "center",
            padding: "40px",
            textAlign: "center",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <div style={{ maxWidth: "500px" }}>
            <h1 style={{ fontSize: "48px", marginBottom: "16px" }}>😵</h1>
            <h2 style={{ color: "#ef4444", marginBottom: "12px" }}>
              حصل خطأ غير متوقع
            </h2>
            <p style={{ color: "#64748b", marginBottom: "24px" }}>
              نعتذر عن هذا الخطأ. جرّس تحديث الصفحة أو تواصل معنا لو استمرت
              المشكلة.
            </p>
            {this.state.error && (
              <p
                dir="ltr"
                style={{
                  fontSize: "12px",
                  color: "#94a3b8",
                  backgroundColor: "#f1f5f9",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  marginBottom: "24px",
                  overflowWrap: "anywhere",
                  direction: "ltr",
                }}
              >
                {String(this.state.error.message || this.state.error)}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = "/";
              }}
              style={{
                padding: "12px 24px",
                background: "#2563eb",
                color: "#fff",
                border: "none",
                borderRadius: "10px",
                fontSize: "16px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              الرجوع للرئيسية
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
