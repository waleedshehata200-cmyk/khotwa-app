import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// يعيد التمرير لأعلى الصفحة عند كل تنقّل بين المسارات
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default ScrollToTop;
