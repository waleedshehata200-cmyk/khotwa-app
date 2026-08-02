import { useEffect, useState } from "react";
import { fetchSubscriptionPlans, saveSubscriptionPlans } from "../../utils/plansRepository";
import { Loading } from "../Loading.jsx";
import { useToast } from "../../contexts/useToast.js";
import "../../styles/AdminPlansTab.css";

export default function AdminPlansTab() {
  const showToast = useToast();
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
    showToast("تم حفظ أسعار الباقات بنجاح.", "success");
  }

return (
    <>
      <h1>إدارة أسعار الاشتراك</h1>
      <p className="plans-intro">
        عدّل الأسعار والمزايا كما تشاء. التغييرات تُحفظ فوراً وتظهر للطلاب.
      </p>
      {plansLoading ? <Loading text="جاري تحميل الباقات..." /> : (
        <div className="plans-grid">
          {plans.map((plan) => (
            <div key={plan.id} className={`plan-card ${plan.popular ? "popular" : ""}`}>
              <div className="plan-card-header">
                <h3>{plan.name}</h3>
                <label htmlFor={`plan-popular-${plan.id}`} className="popular-checkbox-label">
                  <input id={`plan-popular-${plan.id}`} type="checkbox" checked={plan.popular} onChange={(e) => handlePlanChange(plan.id, "popular", e.target.checked)} />
                  <span>الأكثر شيوعاً</span>
                </label>
              </div>

              <div className="plan-fields-grid">
                <div className="form-group">
                  <label htmlFor={`plan-price-${plan.id}`}>السعر (جنيه)</label>
                  <input id={`plan-price-${plan.id}`} type="number" value={plan.price} onChange={(e) => handlePlanChange(plan.id, "price", Number(e.target.value))} min="0" />
                </div>
                <div className="form-group">
                  <label htmlFor={`plan-period-${plan.id}`}>المدة</label>
                  <input id={`plan-period-${plan.id}`} type="text" value={plan.period} onChange={(e) => handlePlanChange(plan.id, "period", e.target.value)} placeholder="شهر" />
                </div>
                <div className="form-group">
                  <label htmlFor={`plan-discount-${plan.id}`}>خصم (اختياري)</label>
                  <input id={`plan-discount-${plan.id}`} type="text" value={plan.discount || ""} onChange={(e) => handlePlanChange(plan.id, "discount", e.target.value)} placeholder="وفر 16%" />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor={`plan-features-${plan.id}`}>المزايا (ميزة في كل سطر)</label>
                <textarea
                  id={`plan-features-${plan.id}`}
                  className="plan-features-textarea"
                  value={(plan.features || []).join("\n")}
                  onChange={(e) => handlePlanFeaturesChange(plan.id, e.target.value)}
                  rows="5"
                />
              </div>
            </div>
          ))}
        </div>
      )}
      <button onClick={handleSavePlans} className="btn-admin-submit-large save-plans-btn">
        💾 حفظ الأسعار
      </button>
    </>
  );
}
