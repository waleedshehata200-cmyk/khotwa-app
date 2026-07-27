export function Loading({ text = "جاري التحميل..." }) {
  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        padding: "60px 20px",
        textAlign: "center",
      }}
    >
      <div>
        <div
          style={{
            width: "40px",
            height: "40px",
            border: "4px solid #e2e8f0",
            borderTopColor: "#2563eb",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
            margin: "0 auto 16px",
          }}
        />
        <p style={{ color: "#64748b", fontSize: "16px" }}>{text}</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

export function ErrorMessage({ text = "حدث خطأ غير متوقع.", onRetry }) {
  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        padding: "60px 20px",
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: "400px" }}>
        <p style={{ fontSize: "48px", marginBottom: "12px" }}>⚠️</p>
        <p style={{ color: "#ef4444", fontSize: "16px", marginBottom: "16px" }}>
          {text}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            style={{
              padding: "10px 20px",
              background: "#2563eb",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            إعادة المحاولة
          </button>
        )}
      </div>
    </div>
  );
}
