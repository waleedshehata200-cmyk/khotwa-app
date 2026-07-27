import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchAllSubscriptionRequests,
  processSubscriptionRequest,
} from "../../utils/subscriptionRequestsRepository";
import { Loading } from "../Loading.jsx";

const PAGE_SIZE = 20;

export default function AdminRequestsTab() {
  const [subscriptionRequests, setSubscriptionRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const loadRequests = useCallback(async () => {
    setRequestsLoading(true);
    try {
      const reqs = await fetchAllSubscriptionRequests();
      setSubscriptionRequests(reqs);
    } catch (e) {
      console.error(e);
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleProcessRequest(requestId, action) {
    try {
      await processSubscriptionRequest(requestId, action);
      alert(action === "approve" ? "تم تفعيل الاشتراك بنجاح." : "تم رفض الطلب.");
      loadRequests();
    } catch (e) {
      alert("حدث خطأ أثناء معالجة الطلب.");
    }
  }

  // ترتيب: pending أولاً، ثم بالتاريخ (الأحدث أولاً)
  const sortedRequests = useMemo(() => {
    return [...subscriptionRequests].sort((a, b) => {
      // pending أولاً
      if (a.status === "pending" && b.status !== "pending") return -1;
      if (b.status === "pending" && a.status !== "pending") return 1;
      // ثم بالتاريخ (الأحدث أولاً)
      const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
      const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
      return timeB - timeA;
    });
  }, [subscriptionRequests]);

  // بحث بالبريد أو اسم الباقة
  const filteredRequests = useMemo(() => {
    if (!searchTerm.trim()) return sortedRequests;
    const term = searchTerm.trim().toLowerCase();
    return sortedRequests.filter(
      (r) =>
        (r.userEmail || "").toLowerCase().includes(term) ||
        (r.planName || "").toLowerCase().includes(term) ||
        (r.status || "").toLowerCase().includes(term)
    );
  }, [sortedRequests, searchTerm]);

  // Pagination
  const totalPages = Math.ceil(filteredRequests.length / PAGE_SIZE);
  const paginatedRequests = filteredRequests.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // إعادة ضبط الصفحة عند البحث
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const pendingCount = subscriptionRequests.filter(r => r.status === "pending").length;

  return (
    <>
      <h1>طلبات الاشتراك {pendingCount > 0 ? `(${pendingCount})` : ""}</h1>
      <p style={{ color: "#64748b", marginBottom: "20px" }}>
        مراجعة وتفعيل طلبات الاشتراك من الطلاب.
      </p>

      {/* بحث */}
      {subscriptionRequests.length > 0 && (
        <div style={{ marginBottom: "16px" }}>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث بالبريد أو اسم الباقة..."
            style={{
              width: "100%",
              maxWidth: "400px",
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "14px",
              boxSizing: "border-box",
            }}
          />
          {searchTerm && (
            <span style={{ color: "#64748b", fontSize: "13px", marginRight: "12px" }}>
              {filteredRequests.length} نتيجة
            </span>
          )}
        </div>
      )}

      {requestsLoading ? <Loading text="جاري تحميل الطلبات..." /> : (
        filteredRequests.length === 0 ? (
          <p style={{ color: "#94a3b8", textAlign: "center", padding: "40px" }}>
            {searchTerm ? "لا توجد نتائج مطابقة." : "لا توجد طلبات اشتراك حالياً."}
          </p>
        ) : (
          <>
            <div style={{ display: "grid", gap: "12px" }}>
              {paginatedRequests.map((req) => (
                <div key={req.id} style={{
                  background: req.status === "pending" ? "#fff" : "#f8fafc",
                  border: `1px solid ${req.status === "pending" ? "#f59e0b" : "#e2e8f0"}`,
                  borderRadius: "12px",
                  padding: "16px 20px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}>
                  <div>
                    <p style={{ fontWeight: "bold", color: "#1e293b", margin: 0 }}>
                      {req.userEmail || req.userId}
                    </p>
                    <p style={{ color: "#64748b", fontSize: "14px", margin: "4px 0" }}>
                      باقة: <strong>{req.planName}</strong> — {req.planPrice} جنيه
                    </p>
                    <p style={{ fontSize: "12px", color: "#94a3b8", margin: 0 }}>
                      {req.createdAt?.toDate ? new Date(req.createdAt.toDate()).toLocaleString("ar-EG") : "تاريخ غير محدد"}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    {req.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleProcessRequest(req.id, "approve")}
                          style={{
                            padding: "8px 16px",
                            borderRadius: "8px",
                            border: "none",
                            background: "#16a34a",
                            color: "#fff",
                            fontWeight: "bold",
                            cursor: "pointer",
                            fontSize: "14px",
                          }}
                        >
                          تفعيل
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProcessRequest(req.id, "reject")}
                          style={{
                            padding: "8px 16px",
                            borderRadius: "8px",
                            border: "none",
                            background: "#ef4444",
                            color: "#fff",
                            fontWeight: "bold",
                            cursor: "pointer",
                            fontSize: "14px",
                          }}
                        >
                          رفض
                        </button>
                      </>
                    ) : (
                      <span style={{
                        padding: "6px 14px",
                        borderRadius: "20px",
                        fontSize: "13px",
                        fontWeight: "bold",
                        background: req.status === "approved" ? "#dcfce7" : "#fee2e2",
                        color: req.status === "approved" ? "#16a34a" : "#ef4444",
                      }}>
                        {req.status === "approved" ? "مُفعَّل" : "مرفوض"}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "20px" }}>
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: currentPage === 1 ? "#f1f5f9" : "#fff",
                    color: currentPage === 1 ? "#94a3b8" : "#334155",
                    cursor: currentPage === 1 ? "default" : "pointer",
                    fontSize: "14px",
                  }}
                >
                  السابق
                </button>
                <span style={{ padding: "8px 14px", color: "#64748b", fontSize: "14px" }}>
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: currentPage === totalPages ? "#f1f5f9" : "#fff",
                    color: currentPage === totalPages ? "#94a3b8" : "#334155",
                    cursor: currentPage === totalPages ? "default" : "pointer",
                    fontSize: "14px",
                  }}
                >
                  التالي
                </button>
              </div>
            )}
          </>
        )
      )}
    </>
  );
}
