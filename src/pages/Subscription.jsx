import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../utils/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  getStudentData,
  fetchSubscriptionPlans,
  createSubscriptionRequest,
  fetchMySubscriptionRequests,
} from "../utils/storage";
import { Loading } from "../components/Loading.jsx";
import { isSubscriptionActive } from "../utils/studentRepository";
import { useToast } from "../contexts/useToast.js";

function Subscription() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [plans, setPlans] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(null); // planId being submitted

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      const promises = [fetchSubscriptionPlans().then(setPlans)];
      if (currentUser) {
        promises.push(getStudentData().then(setStudent));
        promises.push(fetchMySubscriptionRequests().then(setMyRequests));
      }
      await Promise.all(promises);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return <Loading text="جاري تحميل الباقات..." />;
  }

  const isActive = isSubscriptionActive(student);
  const activePlans = plans.filter((p) => p.active !== false);

  // فحص هل فيه طلب pending لكل باقة
  function getRequestForPlan(planId) {
    return myRequests.find(
      (r) => r.planId === planId && r.status === "pending"
    );
  }

  async function handleSubscribe(plan) {
    if (!user) {
      navigate("/login");
      return;
    }
    setSubmitting(plan.id);
    try {
      const result = await createSubscriptionRequest(plan.id);
      if (result.status === "already_pending") {
        showToast(
          "لديك طلب اشتراك معلق بالفعل لهذه الباقة. سيتم مراجعته وتفعيله قريبًا.",
          "info"
        );
      } else if (result.status === "pending") {
        showToast(
          `تم إرسال طلب الاشتراك في باقة ${plan.name} بنجاح! سيتم مراجعة طلبك وتفعيل الاشتراك خلال 24 ساعة.`,
          "success",
          5000
        );
        // تحديث قائمة الطلبات
        setMyRequests((prev) => [
          ...prev,
          { id: result.id, planId: plan.id, status: "pending" },
        ]);
      }
    } catch (error) {
      console.error("تعذر إرسال طلب الاشتراك:", error);
      showToast("حدث خطأ أثناء إرسال الطلب. حاول مرة أخرى.", "error");
    } finally {
      setSubmitting(null);
    }
  }

  function getButtonState(plan) {
    if (isActive) return { text: "مشترك بالفعل", disabled: true, bg: "#94a3b8" };
    if (submitting === plan.id) return { text: "جاري الإرسال...", disabled: true, bg: "#94a3b8" };
    const pendingReq = getRequestForPlan(plan.id);
    if (pendingReq) return { text: "⏳ طلب قيد المراجعة", disabled: true, bg: "#f59e0b" };
    return {
      text: "اشترك الآن",
      disabled: false,
      bg: plan.popular ? "#2563eb" : "#1e293b",
    };
  }

  return (
    <main dir="rtl" style={{ minHeight: "100vh", background: "#f8fafc", padding: "40px 20px" }}>
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <h1 style={{ fontSize: "32px", color: "#1e293b", marginBottom: "12px" }}>
            اختر الباقة المناسبة لك
          </h1>
          <p style={{ color: "#64748b", fontSize: "16px" }}>
            اشترك واستمتع بكل المواد والاختبارات بدون قيود.
          </p>
        </div>

        {isActive && (
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #86efac",
              borderRadius: "12px",
              padding: "16px",
              textAlign: "center",
              marginBottom: "30px",
            }}
          >
            <p style={{ color: "#16a34a", fontWeight: "bold" }}>
              🎉 أنت مشترك حالياً! ينتهي اشتراكك في{" "}
              {student.subscription?.expiresAt
                ? new Date(
                    student.subscription.expiresAt.toDate
                      ? student.subscription.expiresAt.toDate()
                      : student.subscription.expiresAt
                  ).toLocaleDateString("ar-EG")
                : "تاريخ غير محدد"}
            </p>
          </div>
        )}

        {/* طلبات قيد المراجعة */}
        {!isActive && myRequests.filter((r) => r.status === "pending").length > 0 && (
          <div
            style={{
              background: "#fffbeb",
              border: "1px solid #fde68a",
              borderRadius: "12px",
              padding: "16px",
              marginBottom: "30px",
              textAlign: "center",
            }}
          >
            <p style={{ color: "#92400e", fontWeight: "bold", margin: 0 }}>
              ⏳ لديك {myRequests.filter((r) => r.status === "pending").length} طلب(ات)
              اشتراك قيد المراجعة. سيتم التفعيل بعد المراجعة.
            </p>
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "24px",
            alignItems: "start",
          }}
        >
          {activePlans.map((plan) => {
            const btnState = getButtonState(plan);
            return (
              <div
                key={plan.id}
                style={{
                  background: "#fff",
                  borderRadius: "16px",
                  border: plan.popular
                    ? "2px solid #2563eb"
                    : "1px solid #e2e8f0",
                  padding: "32px 24px",
                  position: "relative",
                  boxShadow: plan.popular
                    ? "0 10px 30px rgba(37, 99, 235, 0.15)"
                    : "0 2px 10px rgba(0,0,0,0.05)",
                }}
              >
                {plan.popular && (
                  <div
                    style={{
                      position: "absolute",
                      top: "-12px",
                      right: "50%",
                      transform: "translateX(50%)",
                      background: "#2563eb",
                      color: "#fff",
                      padding: "4px 16px",
                      borderRadius: "20px",
                      fontSize: "13px",
                      fontWeight: "bold",
                    }}
                  >
                    الأكثر شيوعاً
                  </div>
                )}

                {plan.discount && (
                  <span
                    style={{
                      background: "#fef3c7",
                      color: "#b45309",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                  >
                    {plan.discount}
                  </span>
                )}

                <h3
                  style={{
                    fontSize: "22px",
                    color: "#1e293b",
                    marginTop: "12px",
                    marginBottom: "8px",
                  }}
                >
                  {plan.name}
                </h3>

                <div style={{ marginBottom: "20px" }}>
                  <span style={{ fontSize: "36px", fontWeight: "bold", color: "#2563eb" }}>
                    {plan.price}
                  </span>
                  <span style={{ color: "#64748b", fontSize: "16px" }}>
                    {" "}
                    جنيه / {plan.period}
                  </span>
                </div>

                <ul
                  style={{
                    listStyle: "none",
                    padding: 0,
                    marginBottom: "24px",
                  }}
                >
                  {(plan.features || []).map((feature) => (
                    <li
                      key={feature}
                      style={{
                        padding: "6px 0",
                        color: "#334155",
                        fontSize: "14px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span style={{ color: "#16a34a" }}>✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  disabled={btnState.disabled}
                  onClick={() => handleSubscribe(plan)}
                  style={{
                    width: "100%",
                    padding: "14px",
                    border: "none",
                    borderRadius: "10px",
                    background: btnState.bg,
                    color: "#fff",
                    fontSize: "16px",
                    fontWeight: "bold",
                    cursor: btnState.disabled ? "default" : "pointer",
                    opacity: btnState.disabled ? 0.7 : 1,
                    transition: "opacity 0.2s",
                  }}
                >
                  {btnState.text}
                </button>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: "40px",
            textAlign: "center",
            color: "#64748b",
            fontSize: "14px",
          }}
        >
          <p>
            طرق الدفع المدعومة: InstaPay.
          </p>
          <p style={{ marginTop: "8px", fontWeight: "bold", color: "#334155" }}>
            🔢 رقم InstaPay: سيُرسل لك عبر واتساب بعد إنشاء طلب الاشتراك.
          </p>
          <p style={{ marginTop: "8px" }}>
            للدفع والتواصل عبر واتساب:{" "}
            <a
              href="https://wa.me/201153565532"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#2563eb", fontWeight: "bold" }}
            >
              01153565532
            </a>
          </p>
          <p style={{ marginTop: "8px" }}>
            للتواصل عبر البريد:{" "}
            <a
              href="mailto:waleedshehata200@gmail.com"
              style={{ color: "#2563eb", fontWeight: "bold" }}
            >
              waleedshehata200@gmail.com
            </a>
          </p>
        </div>
      </div>
    </main>
  );
}

export default Subscription;
