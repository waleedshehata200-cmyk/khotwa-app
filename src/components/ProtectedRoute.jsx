import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "../utils/firebase.js";
import { AdminRoleProvider } from "../contexts/AdminRoleContext.jsx";

function ProtectedRoute({ children, requireAdmin = false }) {
  const location = useLocation();
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState(null);
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setIsCheckingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isCheckingAuth) {
      return;
    }

    if (!requireAdmin) {
      setIsCheckingAdmin(false);
      return;
    }

    if (!firebaseUser) {
      setIsAdmin(false);
      setAdminRole(null);
      setIsCheckingAdmin(false);
      return;
    }

    setIsCheckingAdmin(true);

    getDoc(doc(db, "admins", firebaseUser.uid))
      .then((adminDoc) => {
        if (adminDoc.exists()) {
          setIsAdmin(true);
          setAdminRole(adminDoc.data().role || "superadmin");
        } else {
          setIsAdmin(false);
          setAdminRole(null);
        }
      })
      .catch((error) => {
        console.error("تعذر التحقق من صلاحية الأدمن:", error);
        setIsAdmin(false);
        setAdminRole(null);
      })
      .finally(() => {
        setIsCheckingAdmin(false);
      });
  }, [requireAdmin, firebaseUser, isCheckingAuth]);

  if (isCheckingAuth || (requireAdmin && isCheckingAdmin)) {
    return (
      <main
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontSize: "18px",
          color: "#334155",
        }}
      >
        جارٍ التحقق من تسجيل الدخول...
      </main>
    );
  }

  // الدخول يكون من Firebase Auth فقط — بدون localStorage
  if (!firebaseUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (requireAdmin) {
    return (
      <AdminRoleProvider role={adminRole}>
        {children}
      </AdminRoleProvider>
    );
  }

  return children;
}

export default ProtectedRoute;
