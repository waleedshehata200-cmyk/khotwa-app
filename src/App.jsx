import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

// صفحات تُحمَّل مباشرة (خفيفة)
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

// صفحات تُحمَّل عند الطلب (code splitting)
const SubjectsPage = lazy(() => import("./pages/Subjects"));
const SubjectDetails = lazy(() => import("./pages/SubjectDetails"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Lesson = lazy(() => import("./pages/Lesson"));
const Quiz = lazy(() => import("./pages/Quiz"));
const Profile = lazy(() => import("./pages/Profile"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const Subscription = lazy(() => import("./pages/Subscription"));

function PageLoader() {
  return (
    <main
      dir="rtl"
      style={{
        minHeight: "60vh",
        display: "grid",
        placeItems: "center",
        textAlign: "center",
      }}
    >
      <div>
        <p style={{ fontSize: "32px", marginBottom: "8px" }}>⏳</p>
        <p style={{ color: "#64748b", fontSize: "16px" }}>جاري التحميل...</p>
      </div>
    </main>
  );
}

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route
          path="/"
          element={
            <MainLayout>
              <Home />
            </MainLayout>
          }
        />

        <Route
          path="/subjects"
          element={
            <MainLayout>
              <SubjectsPage />
            </MainLayout>
          }
        />

        <Route
          path="/subject/:id"
          element={
            <MainLayout>
              <SubjectDetails />
            </MainLayout>
          }
        />

        <Route
          path="/subject/:subjectId/lesson/:lessonId"
          element={
            <MainLayout>
              <Lesson />
            </MainLayout>
          }
        />

        <Route
          path="/subject/:subjectId/lesson/:lessonId/quiz"
          element={
            <MainLayout>
              <Quiz />
            </MainLayout>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Dashboard />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Profile />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <MainLayout>
                <AdminPanel />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route
          path="/subscription"
          element={
            <MainLayout>
              <Subscription />
            </MainLayout>
          }
        />

        <Route
          path="*"
          element={
            <MainLayout>
              <main
                dir="rtl"
                style={{
                  minHeight: "50vh",
                  display: "grid",
                  placeItems: "center",
                  padding: "40px",
                  textAlign: "center",
                }}
              >
                <div>
                  <h1>الصفحة غير موجودة</h1>
                  <p>
                    الرابط الذي طلبته غير متاح في منصة خطوة.
                  </p>
                </div>
              </main>
            </MainLayout>
          }
        />
      </Routes>
    </Suspense>
  );
}

export default App;
