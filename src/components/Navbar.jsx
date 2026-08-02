import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "../utils/firebase";
import { useToast } from "../contexts/useToast.js";
import { STUDENT_STORAGE_KEY } from "../utils/studentRepository.js";
import "../styles/Navbar.css";

function Navbar() {
  const navigate = useNavigate();
  const showToast = useToast();

  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setIsAdmin(false);
        return;
      }

      getDoc(doc(db, "admins", currentUser.uid))
        .then((adminDoc) => {
          setIsAdmin(adminDoc.exists());
        })
        .catch((error) => {
          console.error("تعذر التحقق من صلاحية الأدمن:", error);
          setIsAdmin(false);
        });
    });

    return () => unsubscribe();
  }, []);

  async function handleLogout() {
    try {
      await signOut(auth);
      localStorage.removeItem(STUDENT_STORAGE_KEY);
      navigate("/");
      setMenuOpen(false);
    } catch (error) {
      console.error("تعذر تسجيل الخروج:", error);
      showToast("حدث خطأ أثناء تسجيل الخروج.", "error");
    }
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <nav className="navbar" dir="rtl">
      <Link to="/" className="logo" onClick={closeMenu} aria-label="الصفحة الرئيسية - خطوة">
        خطوة
      </Link>

      <button
        type="button"
        className={`hamburger ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="فتح القائمة"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <ul className={`nav-links ${menuOpen ? "open" : ""}`}>
        <li>
          <Link to="/" onClick={closeMenu}>
            الرئيسية
          </Link>
        </li>

        <li>
          <Link to="/subjects" onClick={closeMenu}>
            المواد
          </Link>
        </li>

        <li>
          <Link to="/subscription" onClick={closeMenu}>
            الباقات
          </Link>
        </li>

        {user && (
          <>
            <li>
              <Link to="/dashboard" onClick={closeMenu}>
                لوحة الطالب
              </Link>
            </li>

            <li>
              <Link to="/profile" onClick={closeMenu}>
                الملف الشخصي
              </Link>
            </li>
          </>
        )}

        {isAdmin && (
          <li>
            <Link to="/admin" onClick={closeMenu}>
              لوحة الإدارة
            </Link>
          </li>
        )}

        <li>
          <a href="#footer" onClick={closeMenu}>
            تواصل معنا
          </a>
        </li>

        <li className="nav-auth-btn">
          <a href="https://github.com/waleedshehata200-cmyk/khotwa-app/releases/download/v1.0/app-debug.apk" className="download-app-btn" target="_blank" rel="noopener noreferrer" onClick={closeMenu} aria-label="تحميل تطبيق أندرويد">
            📱 تحميل التطبيق
          </a>
          {user ? (
            <button
              type="button"
              className="login-btn"
              onClick={handleLogout}
            >
              تسجيل الخروج
            </button>
          ) : (
            <Link to="/login" className="login-btn" onClick={closeMenu}>
              تسجيل الدخول
            </Link>
          )}
        </li>
      </ul>

      <div className="nav-desktop-auth">
        <a href="https://github.com/waleedshehata200-cmyk/khotwa-app/releases/download/v1.0/app-debug.apk" className="download-app-btn" target="_blank" rel="noopener noreferrer" aria-label="تحميل تطبيق أندرويد">
          📱 تحميل التطبيق
        </a>
        {user ? (
          <button type="button" className="login-btn" onClick={handleLogout}>
            تسجيل الخروج
          </button>
        ) : (
          <Link to="/login" className="login-btn">
            تسجيل الدخول
          </Link>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
