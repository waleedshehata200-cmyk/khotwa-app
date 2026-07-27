import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import initialSubjectsData from "../data/subjectsData";
import { fetchPlatformSubjects } from "../utils/storage";
import { Loading } from "../components/Loading.jsx";
import "../styles/Subjects.css";

const stageNames = {
  prep: "المرحلة الإعدادية",
  secondary: "المرحلة الثانوية",
};

function Subjects() {
  const [searchParams] = useSearchParams();
  const [subjects, setSubjects] = useState(initialSubjectsData);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    fetchPlatformSubjects(initialSubjectsData)
      .then(setSubjects)
      .finally(() => setLoading(false));
  }, []);

  const selectedStage = searchParams.get("stage");
  const selectedGrade = searchParams.get("grade");

  const filteredSubjects = useMemo(() => {
    return subjects.filter((subject) => {
      const stageMatches =
        !selectedStage || subject.stages.includes(selectedStage);

      const gradeMatches =
        !selectedGrade || subject.grades.includes(selectedGrade);

      const searchMatches =
        !searchQuery.trim() ||
        subject.name.includes(searchQuery.trim()) ||
        subject.description.includes(searchQuery.trim());

      const statusMatches =
        filterStatus === "all" ||
        (filterStatus === "available" && subject.status === "available") ||
        (filterStatus === "comingSoon" && subject.status === "comingSoon");

      return stageMatches && gradeMatches && searchMatches && statusMatches;
    });
  }, [subjects, selectedStage, selectedGrade, searchQuery, filterStatus]);

  const pageTitle = selectedGrade
    ? `مواد ${selectedGrade}`
    : "المواد الدراسية";

  if (loading) return <Loading text="جاري تحميل المواد..." />;

  return (
    <main className="subjects-page" dir="rtl">
      <h1>{pageTitle}</h1>

      <p>
        {selectedStage
          ? `استعرض المواد الخاصة بـ ${stageNames[selectedStage]}${
              selectedGrade ? ` — ${selectedGrade}` : ""
            }.`
          : "اختر المادة التي تريد البدء في دراستها."}
      </p>

      {/* شريط البحث والتصفية */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          justifyContent: "center",
          marginBottom: "24px",
          padding: "0 20px",
        }}
      >
        <input
          type="text"
          placeholder="ابحث عن مادة..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            padding: "10px 16px",
            borderRadius: "10px",
            border: "1px solid #cbd5e1",
            fontSize: "15px",
            minWidth: "200px",
            flex: "1",
            maxWidth: "400px",
          }}
        />

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{
            padding: "10px 16px",
            borderRadius: "10px",
            border: "1px solid #cbd5e1",
            fontSize: "14px",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          <option value="all">كل المواد</option>
          <option value="available">متاحة الآن</option>
          <option value="comingSoon">قريباً</option>
        </select>
      </div>

      <div className="subjects-grid">
        {filteredSubjects.length > 0 ? (
          filteredSubjects.map((subject) => {
            const isAvailable = subject.status === "available";

            const cardContent = (
              <>
                <div className="subject-icon">{subject.icon}</div>

                <h3>{subject.name}</h3>

                <p
                  style={{
                    marginTop: "10px",
                    color: "#555",
                    fontSize: "15px",
                    minHeight: "48px",
                  }}
                >
                  {subject.description}
                </p>

                <p
                  style={{
                    marginTop: "10px",
                    color: "#64748b",
                    fontSize: "14px",
                  }}
                >
                  {(subject.units || []).length > 0
                    ? `${(subject.units || []).length} وحدة — ${(subject.units || []).reduce((a, u) => a + (u.lessons || []).length, 0)} درس`
                    : `${(subject.lessons || []).length} درس`}
                </p>

                {subject.access === "premium" && (
                  <span
                    style={{
                      marginTop: "8px",
                      background: "#fef3c7",
                      color: "#b45309",
                      padding: "2px 10px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                  >
                    💎 Premium
                  </span>
                )}

                <span
                  className={`card-badge ${
                    isAvailable ? "badge-available" : "badge-coming-soon"
                  }`}
                  style={{
                    marginTop: "10px",
                    display: "inline-block",
                  }}
                >
                  {isAvailable ? "متاح الآن" : "قريبًا"}
                </span>
              </>
            );

            if (isAvailable) {
              return (
                <Link
                  key={subject.id}
                  to={`/subject/${subject.id}`}
                  className="subject-card"
                >
                  {cardContent}
                </Link>
              );
            }

            return (
              <article
                key={subject.id}
                className="subject-card"
                style={{
                  cursor: "default",
                  opacity: 0.8,
                }}
              >
                {cardContent}
              </article>
            );
          })
        ) : (
          <p
            style={{
              gridColumn: "1 / -1",
              textAlign: "center",
              color: "#64748b",
              padding: "40px",
            }}
          >
            {searchQuery
              ? `لا توجد نتائج لبحث "${searchQuery}".`
              : "لا توجد مواد مطابقة للاختيار الحالي."}
          </p>
        )}
      </div>
    </main>
  );
}

export default Subjects;
