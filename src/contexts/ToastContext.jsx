import { useCallback, useRef, useState } from "react";
import { ToastContext } from "./toastContext.js";

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "success", duration = 3000) => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        style={{
          position: "fixed",
          top: "20px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10000,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          alignItems: "center",
          pointerEvents: "none",
          width: "min(90vw, 420px)",
        }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            style={{
              background:
                toast.type === "error"
                  ? "#ef4444"
                  : toast.type === "info"
                  ? "#2563eb"
                  : "#16a34a",
              color: "#fff",
              padding: "12px 20px",
              borderRadius: "10px",
              boxShadow: "0 6px 18px rgba(0,0,0,0.15)",
              fontSize: "15px",
              fontWeight: "500",
              textAlign: "center",
              maxWidth: "100%",
              whiteSpace: "pre-wrap",
              animation: "toastIn 0.25s ease",
            }}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
