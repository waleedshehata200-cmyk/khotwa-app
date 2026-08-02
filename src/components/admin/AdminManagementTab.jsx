import { useEffect, useState } from "react";
import { fetchAdmins, setAdminRole, removeAdmin } from "../../utils/storage";
import { ADMIN_ROLES } from "../../utils/adminPermissions.js";
import "../../styles/AdminManagementTab.css";

export default function AdminManagementTab() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newUserId, setNewUserId] = useState("");
  const [newRole, setNewRole] = useState("content_admin");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function loadAdmins() {
    setLoading(true);
    setErrorMsg("");
    try {
      const list = await fetchAdmins();
      setAdmins(list);
    } catch (error) {
      console.error("تعذر جلب الأدمنز:", error);
      setErrorMsg("تعذر جلب قائمة الأدمنز. تأكد من صلاحياتك.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  async function handleAddAdmin(event) {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    if (!newUserId.trim()) {
      setErrorMsg("اكتب معرّف المستخدم (UID) أولاً.");
      return;
    }
    try {
      await setAdminRole(newUserId.trim(), newRole);
      setSuccessMsg(`تمت إضافة الأدمن بنجاح بدور ${ADMIN_ROLES[newRole].label}.`);
      setNewUserId("");
      await loadAdmins();
    } catch (error) {
      console.error("تعذر إضافة الأدمن:", error);
      setErrorMsg("تعذر إضافة الأدمن. حاول مرة أخرى.");
    }
  }

  async function handleRemoveAdmin(userId) {
    if (!window.confirm("هل أنت متأكد من إزالة صلاحية الأدمن؟")) return;
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await removeAdmin(userId);
      setSuccessMsg("تمت إزالة صلاحية الأدمن.");
      await loadAdmins();
    } catch (error) {
      console.error("تعذر إزالة الأدمن:", error);
      setErrorMsg("تعذر إزالة الأدمن. حاول مرة أخرى.");
    }
  }

  return (
    <>
      <h1>إدارة الأدمنز</h1>

      <form className="admin-form" onSubmit={handleAddAdmin}>
        <h3>إضافة أدمن جديد</h3>
        <p className="management-intro">
          أدخل معرّف المستخدم (UID) من Firebase Auth، ثم اختر الدور المناسب.
        </p>
        <div className="form-row-flex">
          <div className="form-group">
            <label htmlFor="admin-uid">معرّف المستخدم (UID)</label>
            <input
              id="admin-uid"
              type="text"
              value={newUserId}
              onChange={(e) => setNewUserId(e.target.value)}
              placeholder="مثلاً: abc123..."
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="admin-role">الدور</label>
            <select id="admin-role" value={newRole} onChange={(e) => setNewRole(e.target.value)} required>
              {Object.entries(ADMIN_ROLES).map(([key, config]) => (
                <option key={key} value={key}>{config.label}</option>
              ))}
            </select>
          </div>
        </div>
        <button type="submit" className="btn-admin-submit-large">إضافة أدمن</button>
      </form>

      {errorMsg && (
        <div className="admin-alert admin-alert-error">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="admin-alert admin-alert-success">
          {successMsg}
        </div>
      )}

      <h3>قائمة الأدمنز</h3>
      {loading ? (
        <p className="loading-state">جاري التحميل...</p>
      ) : admins.length === 0 ? (
        <p className="empty-state">لا يوجد أدمنز مسجلين.</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>معرّف المستخدم</th>
                <th>الدور</th>
                <th>الوصف</th>
                <th>إجراء</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((admin) => (
                <tr key={admin.id}>
                  <td><code>{admin.id}</code></td>
                  <td>{ADMIN_ROLES[admin.role]?.label || admin.role}</td>
                  <td>{ADMIN_ROLES[admin.role]?.description || "—"}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-delete"
                      onClick={() => handleRemoveAdmin(admin.id)}
                    >
                      إزالة
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
