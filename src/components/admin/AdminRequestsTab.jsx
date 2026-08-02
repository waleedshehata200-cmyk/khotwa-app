import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchAllSubscriptionRequests,
  processSubscriptionRequest,
} from "../../utils/subscriptionRequestsRepository";
import { Loading } from "../Loading.jsx";
import { useToast } from "../../contexts/useToast.js";
import "../../styles/AdminRequestsTab.css";

const PAGE_SIZE = 20;

export default function AdminRequestsTab() {
  const [subscriptionRequests, setSubscriptionRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const showToast = useToast();

  const loadRequests = useCallback(async (append = false, fromDoc = null) => {
    setRequestsLoading(true);
    try {
      const result = await fetchAllSubscriptionRequests(PAGE_SIZE, append ? (fromDoc ?? lastDoc) : null);
      setSubscriptionRequests((prev) => append ? [...prev, ...result.requests] : result.requests);
      setLastDoc(result.lastDoc);
      setHasMore(result.hasMore);
    } catch (e) {
      console.error(e);
    } finally {
      setRequestsLoading(false);
    }
  }, [lastDoc]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleProcessRequest(requestId, action) {
    try {
      await processSubscriptionRequest(requestId, action);
      showToast(action === "approve" ? "تم تفعيل الاشتراك بنجاح." : "تم رفض الطلب.", "success");
      // إعادة تحميل كاملة بعد المعالجة
      await loadRequests(false, null);
    } catch (e) {
      console.error(e);
      showToast("حدث خطأ أثناء معالجة الطلب.", "error");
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
      <p className="requests-intro">
        مراجعة وتفعيل طلبات الاشتراك من الطلاب.
      </p>

      {/* بحث */}
      {subscriptionRequests.length > 0 && (
        <div style={{ marginBottom: "16px" }}>
          <input
            type="text"
            className="search-box"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث بالبريد أو اسم الباقة..."
          />
          {searchTerm && (
            <span className="search-results-count">
              {filteredRequests.length} نتيجة
            </span>
          )}
        </div>
      )}

      {requestsLoading ? <Loading text="جاري تحميل الطلبات..." /> : (
        filteredRequests.length === 0 ? (
          <p className="empty-state">
            {searchTerm ? "لا توجد نتائج مطابقة." : "لا توجد طلبات اشتراك حالياً."}
          </p>
        ) : (
          <>
            <div className="requests-list">
              {paginatedRequests.map((req) => (
                <div key={req.id} className={`request-card ${req.status}`}>
                  <div className="request-info">
                    <p className="user-email">{req.userEmail || req.userId}</p>
                    <p className="plan-details">باقة: <strong>{req.planName}</strong> — {req.planPrice} جنيه</p>
                    <p className="request-date">{req.createdAt?.toDate ? new Date(req.createdAt.toDate()).toLocaleString("ar-EG") : "تاريخ غير محدد"}</p>
                  </div>
                  <div className="request-actions">
                    {req.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleProcessRequest(req.id, "approve")}
                          className="btn-approve"
                        >
                          تفعيل
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProcessRequest(req.id, "reject")}
                          className="btn-reject"
                        >
                          رفض
                        </button>
                      </>
                    ) : (
                      <span className={`status-badge ${req.status === "approved" ? "approved" : "rejected"}`}>
                        {req.status === "approved" ? "مُفعَّل" : "مرفوض"}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                  className="pagination-btn"
                >
                  السابق
                </button>
                <span className="pagination-page">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className="pagination-btn"
                >
                  التالي
                </button>
              </div>
            )}

            {/* Load More من Firestore */}
            {hasMore && (
              <div style={{ textAlign: "center", marginTop: "16px" }}>
                <button
                  type="button"
                  onClick={() => loadRequests(true)}
                  disabled={requestsLoading}
                  className="load-more-btn"
                >
                  {requestsLoading ? "جارٍ التحميل..." : "تحميل المزيد"}
                </button>
              </div>
            )}
          </>
        )
      )}
    </>
  );
}
