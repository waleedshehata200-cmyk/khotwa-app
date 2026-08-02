/* ── Loading Component ── */
export function Loading({ text = "جاري التحميل...", size = "md" }) {
  const sizeMap = {
    sm: 24,
    md: 36,
    lg: 48,
  };
  const diameter = sizeMap[size];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "120px",
        gap: 12,
        direction: "rtl",
      }}
      role="status"
      aria-live="polite"
      aria-label={text}
    >
      <svg
        width={diameter}
        height={diameter}
        viewBox="0 0 50 50"
        style={{ animation: "spin 1s linear infinite" }}
        aria-hidden="true"
      >
        <circle
          cx="25"
          cy="25"
          r="20"
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="90 150"
          style={{ animation: "dash 1.5s ease-in-out infinite" }}
        />
      </svg>
      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes dash {
          0% { stroke-dashoffset: 0; }
          50% { stroke-dashoffset: -40; }
          100% { stroke-dashoffset: -130; }
        }
      `}</style>
      <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", margin: 0 }}>
        {text}
      </p>
    </div>
  );
}

/* ── Empty State Component ── */
export function EmptyState({
  icon = "📭",
  title = "لا توجد بيانات",
  description = "لا توجد نتائج للعرض حالياً.",
  action,
}) {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "var(--space-10) var(--space-4)",
        color: "var(--text-muted)",
      }}
    >
      <div style={{ fontSize: "4rem", marginBottom: "var(--space-4)", lineHeight: 1 }}>
        {icon}
      </div>
      <h3 style={{ margin: "0 0 var(--space-2)", color: "var(--text-secondary)", fontSize: "var(--font-size-xl)" }}>
        {title}
      </h3>
      <p style={{ margin: "0 0 var(--space-6)", maxWidth: "320px", marginLeft: "auto", marginRight: "auto", lineHeight: "var(--line-height-relaxed)" }}>
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          style={{
            padding: "var(--space-3) var(--space-6)",
            fontSize: "var(--font-size-base)",
            fontWeight: "var(--font-weight-semibold)",
            fontFamily: "var(--font-family-base)",
            color: "var(--color-white)",
            background: "var(--color-primary)",
            border: "none",
            borderRadius: "var(--radius-md)",
            cursor: "pointer",
            transition: "background-color var(--transition-fast)",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--color-primary-hover)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "var(--color-primary)"; }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/* ── Error State Component ── */
export function ErrorState({
  icon = "⚠️",
  title = "حدث خطأ",
  description = "تعذر إكمال العملية. يرجى المحاولة مرة أخرى.",
  action,
  onDismiss,
}) {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "var(--space-10) var(--space-4)",
        background: "var(--color-danger-light)",
        border: "1px solid var(--color-danger)",
        borderRadius: "var(--radius-lg)",
        color: "var(--color-danger)",
        direction: "rtl",
      }}
      role="alert"
    >
      <div style={{ fontSize: "3rem", marginBottom: "var(--space-4)", lineHeight: 1 }}>
        {icon}
      </div>
      <h3 style={{ margin: "0 0 var(--space-2)", fontSize: "var(--font-size-xl)", color: "var(--color-danger)" }}>
        {title}
      </h3>
      <p style={{ margin: "0 0 var(--space-6)", maxWidth: "320px", marginLeft: "auto", marginRight: "auto", lineHeight: "var(--line-height-relaxed)" }}>
        {description}
      </p>
      <div style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", flexWrap: "wrap" }}>
        {action && (
          <button
            onClick={action.onClick}
            style={{
              padding: "var(--space-3) var(--space-6)",
              fontSize: "var(--font-size-base)",
              fontWeight: "var(--font-weight-semibold)",
              fontFamily: "var(--font-family-base)",
              color: "var(--color-white)",
              background: "var(--color-danger)",
              border: "none",
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
              transition: "background-color var(--transition-fast)",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--color-danger-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--color-danger)"; }}
          >
            {action.label}
          </button>
        )}
        {onDismiss && (
          <button
            onClick={onDismiss}
            style={{
              padding: "var(--space-3) var(--space-6)",
              fontSize: "var(--font-size-base)",
              fontWeight: "var(--font-weight-medium)",
              fontFamily: "var(--font-family-base)",
              color: "var(--color-danger)",
              background: "transparent",
              border: "1px solid var(--color-danger)",
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
              transition: "all var(--transition-fast)",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--color-danger-light)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
          >
            إغلاق
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Success State Component ── */
export function SuccessState({
  icon = "✅",
  title = "تم بنجاح",
  description = "تمت العملية بنجاح.",
  action,
  onDismiss,
}) {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "var(--space-10) var(--space-4)",
        background: "var(--color-success-light)",
        border: "1px solid var(--color-success)",
        borderRadius: "var(--radius-lg)",
        color: "var(--color-success)",
        direction: "rtl",
      }}
    >
      <div style={{ fontSize: "3rem", marginBottom: "var(--space-4)", lineHeight: 1 }}>
        {icon}
      </div>
      <h3 style={{ margin: "0 0 var(--space-2)", fontSize: "var(--font-size-xl)", color: "var(--color-success)" }}>
        {title}
      </h3>
      <p style={{ margin: "0 0 var(--space-6)", maxWidth: "320px", marginLeft: "auto", marginRight: "auto", lineHeight: "var(--line-height-relaxed)" }}>
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          style={{
            padding: "var(--space-3) var(--space-6)",
            fontSize: "var(--font-size-base)",
            fontWeight: "var(--font-weight-semibold)",
            fontFamily: "var(--font-family-base)",
            color: "var(--color-white)",
            background: "var(--color-success)",
            border: "none",
            borderRadius: "var(--radius-md)",
            cursor: "pointer",
            transition: "background-color var(--transition-fast)",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--color-success-hover)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "var(--color-success)"; }}
        >
          {action.label}
        </button>
      )}
      {onDismiss && (
        <button
          onClick={onDismiss}
          style={{
            marginTop: "var(--space-3)",
            padding: "var(--space-2) var(--space-4)",
            fontSize: "var(--font-size-sm)",
            fontWeight: "var(--font-weight-medium)",
            fontFamily: "var(--font-family-base)",
            color: "var(--color-success)",
            background: "transparent",
            border: "1px solid var(--color-success)",
            borderRadius: "var(--radius-md)",
            cursor: "pointer",
            transition: "all var(--transition-fast)",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--color-success-light)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
        >
          {onDismiss.label || "إغلاق"}
        </button>
      )}
    </div>
  );
}

/* ── Skeleton Loader ── */
export function Skeleton({ variant = "text", width = "100%", height, lines = 3 }) {
  const baseStyle = {
    background: "linear-gradient(90deg, var(--color-gray-200) 25%, var(--color-gray-100) 50%, var(--color-gray-200) 75%)",
    backgroundSize: "200% 100%",
    animation: "shimmer 1.5s infinite",
    borderRadius: "var(--radius-sm)",
  };

  if (variant === "card") {
    return (
      <div style={{ width, minHeight: height || 200, ...baseStyle }} />
    );
  }

  if (variant === "avatar") {
    return (
      <div style={{ width: height || 48, height: height || 48, borderRadius: "50%", ...baseStyle }} />
    );
  }

  if (variant === "button") {
    return (
      <div style={{ width: width || 120, height: 40, ...baseStyle }} />
    );
  }

  // text lines
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          style={{
            width: i === lines - 1 ? "60%" : width,
            height: 16,
            ...baseStyle,
          }}
        />
      ))}
    </div>
  );
}