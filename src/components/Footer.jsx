import "../styles/Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">

        <div className="footer-about">
          <h2>خطوة</h2>
          <p>
            منصة تعليمية تساعد طلاب المرحلتين الإعدادية والثانوية
            على التعلم بطريقة سهلة ومنظمة.
          </p>
        </div>

        <div className="footer-links">
          <h3>روابط سريعة</h3>

          <a href="#">الرئيسية</a>
          <a href="#">المواد</a>
          <a href="#">الاختبارات</a>
          <a href="#">تواصل معنا</a>
        </div>

        <div className="footer-contact">
          <h3>تواصل معنا</h3>

          <p>📧 <a href="mailto:waleedshehata200@gmail.com" style={{ color: "inherit", textDecoration: "none" }}>waleedshehata200@gmail.com</a></p>
          <p>📱 <a href="tel:01153565532" style={{ color: "inherit", textDecoration: "none" }}>01153565532</a></p>
          <p>💬 <a href="https://wa.me/201153565532" target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "none" }}>واتساب</a></p>
          <p>📍 مصر</p>
        </div>

      </div>

      <hr />

      <p className="copyright">
        © 2026 منصة خطوة - جميع الحقوق محفوظة
      </p>
    </footer>
  );
}

export default Footer;