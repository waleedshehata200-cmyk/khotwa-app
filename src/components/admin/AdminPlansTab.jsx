import { useEffect, useState } from "react";
import { fetchSubscriptionPlans, saveSubscriptionPlans } from "../../utils/plansRepository";
import { Loading } from "../Loading.jsx";

export default function AdminPlansTab() {
  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(false);

  useEffect(() => {
    setPlansLoading(true);
    fetchSubscriptionPlans().then((p) => {
      setPlans(p);
      setPlansLoading(false);
    });
  }, []);

  function handlePlanChange(planId, field, value) {
    setPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, [field]: value } : p))
    );
  }

  function handlePlanFeaturesChange(planId, text) {
    setPlans((prev) =>
      prev.map((p) =>
        p.id === planId
          ? { ...p, features: text.split("\n").map((l) => l.trim()).filter(Boolean) }
          : p
      )
    );
  }

  function handleSavePlans() {
    saveSubscriptionPlans(plans);
    alert("تم حفظ أسعار الباقات بنجاح.");
  }

  return (
    <>
      <h1>إدارة أسعار الاشتراك</h1>
      <p style={{ color: "#64748b", marginBottom: "20px" }}>
        عدّل الأسعار والمزايا كما تشاء. التغييرات تُحفظ فوراً وتظهر للطلاب.
      </p>
      {plansLoading ? <Loading text="جاري تحميل الباقات..." /> : (
        <div style={{ display: "grid", gap: "24px" }}>
          {plans.map((plan) => (
            <div key={plan.id} style={{ background: "#fff", border: plan.popular ? "2px solid #2563eb" : "1px solid #e2e8f0", borderRadius: "16px", padding: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, color: "#1e293b" }}>{plan.name}</h3>
                <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                  <input type="checkbox" checked={plan.popular} onChange={(e) => handlePlanChange(plan.id, "popular", e.target.checked)} style={{ accentColor: "#2563eb" }} />
                  <span style={{ fontSize: "13px", color: "#64748b" }}>الأكثر شيوعاً</span>
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label>السعر (جنيه)</label>
                  <input type="number" value={plan.price} onChange={(e) => handlePlanChange(plan.id, "price", Number(e.target.value))} min="0" />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label>المدة</label>
                  <input type="text" value={plan.period} onChange={(e) => handlePlanChange(plan.id, "period", e.target.value)} placeholder="شهر" />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label>خصم (اختياري)</label>
                  <input type="text" value={plan.discount || ""} onChange={(e) => handlePlanChange(plan.id, "discount", e.target.value)} placeholder="وفر 16%" />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label>المزايا (ميزة في كل سطر)</label>
                <textarea
                  value={(plan.features || []).join("\n")}
                  onChange={(e) => handlePlanFeaturesChange(plan.id, e.target.value)}
                  rows="5"
                  style={{ fontSize: "14px" }}
                />
              </div>
            </div>
          ))}

          <button onClick={handleSavePlans} className="btn-admin-submit-large" style={{ maxWidth: "300px", margin: "0 auto" }}>
            💾 حفظ الأسعار
          </button>
        </div>
      )}
    </>
  );
}
