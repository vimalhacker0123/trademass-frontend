import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

function Courses() {
  const navigate = useNavigate();

  const [courses, setCourses] = useState([
    {
      id: 1,
      name: "Forex Trading - Gold",
      tag: "BESTSELLER ⭐",
      fees: 50000,
      duration: "7 Days Live Class + 30 Live Market",
      level: "Beginner to Advanced",
      color: "#0a2a6b",
      topics: ["Forex Basics & Gold Pair", "Live Market Sessions", "Gold Price Action", "Risk Management"],
      students: 124,
    },
    {
      id: 2,
      name: "Crypto Trading",
      tag: "POPULAR 🔥",
      fees: 50000,
      duration: "7 Days Live Class + 30 Live Market",
      level: "Beginner to Advanced",
      color: "#15803d",
      topics: ["Crypto Basics", "BTC / ETH Trading", "Live Market Sessions", "Risk Management"],
      students: 86,
    },
    {
      id: 3,
      name: "Gold",
      tag: "LIVE MARKET 📈",
      fees: 50000,
      duration: "7 Days Live Class + 30 Live Market",
      level: "Beginner to Advanced",
      color: "#b45309",
      topics: ["Gold Trading Basics", "Chart Reading", "Price Action", "Live Trading"],
      students: 64,
    },
    {
      id: 4,
      name: "Third Eye Rules",
      tag: "NEW ✨",
      fees: 50000,
      duration: "7 Days Live Class + 30 Live Market",
      level: "All Levels",
      color: "#7c3aed",
      topics: ["Third Eye Strategy", "Entry / Exit Rules", "Discipline & Psychology", "Live Market Practice"],
      students: 42,
    },
  ]);

  const [newCourse, setNewCourse] = useState({ name: "", fees: "", duration: "" });
  const [notice, setNotice] = useState("");

  const addCourse = (e) => {
    e.preventDefault();
    if (!newCourse.name.trim() || !newCourse.fees) return;

    const feeValue = Number(newCourse.fees);
    if (Number.isNaN(feeValue) || feeValue < 0) return;

    const created = {
      id: Date.now(),
      name: newCourse.name.trim(),
      tag: "NEW ✨",
      fees: feeValue,
      duration: newCourse.duration.trim() || "7 Days Live Class + 30 Live Market",
      level: "All Levels",
      color: "#0a2a6b",
      topics: ["Live Market", "Practical Training"],
      students: 0,
    };

    setCourses((prev) => [...prev, created]);
    setNewCourse({ name: "", fees: "", duration: "" });
    setNotice(`Course added: ${created.name} (₹${created.fees.toLocaleString("en-IN")})`);
  };

  const deleteCourse = (id) => {
    if (window.confirm("Delete this course?")) {
      setCourses((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const totalStudents = courses.reduce((sum, c) => sum + Number(c.students || 0), 0);
  const avgFee = courses.length > 0
    ? Math.round(courses.reduce((sum, c) => sum + Number(c.fees || 0), 0) / courses.length)
    : 0;

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Courses — TradeMass</h2>
          <p style={styles.subtitle}>Learn · Practice · Grow — Trading Education & Training</p>
        </div>
        <span style={styles.countBadge}>{courses.length} Courses</span>
      </div>

      {/* KPI Strip */}
      <div style={styles.kpiRow}>
        <div style={styles.kpiCard}>
          <div style={styles.kpiLabel}>Active Courses</div>
          <div style={{ ...styles.kpiValue, color: "#0a2a6b" }}>{courses.length}</div>
        </div>
        <div style={{ ...styles.kpiCard, background: "#f0fdf4", borderColor: "#bbf7d0" }}>
          <div style={{ ...styles.kpiLabel, color: "#15803d" }}>Total Enrolled</div>
          <div style={{ ...styles.kpiValue, color: "#14532d" }}>{totalStudents.toLocaleString("en-IN")}</div>
        </div>
        <div style={{ ...styles.kpiCard, background: "#eff6ff", borderColor: "#bfdbfe" }}>
          <div style={{ ...styles.kpiLabel, color: "#1d4ed8" }}>Average Fee</div>
          <div style={{ ...styles.kpiValue, color: "#0a2a6b" }}>₹{avgFee.toLocaleString("en-IN")}</div>
        </div>
      </div>

      {notice && (
        <div style={styles.noticeBanner}>
          <span>✅ {notice}</span>
          <button type="button" onClick={() => setNotice("")} style={styles.bannerClose}>✕</button>
        </div>
      )}

      {/* Add Course Form */}
      <form onSubmit={addCourse} style={styles.formCard}>
        <h3 style={styles.sectionTitle}>Add New Course</h3>
        <div style={styles.formGrid}>
          <div style={styles.field}>
            <label style={styles.label}>Course Name *</label>
            <input
              placeholder="e.g. Swing Trading Mastery"
              value={newCourse.name}
              onChange={(e) => setNewCourse({ ...newCourse, name: e.target.value })}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Fees (₹) *</label>
            <input
              type="number"
              min="0"
              placeholder="50000"
              value={newCourse.fees}
              onChange={(e) => setNewCourse({ ...newCourse, fees: e.target.value })}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Duration</label>
            <input
              placeholder="e.g. 7 Days Live Class + 30 Live Market"
              value={newCourse.duration}
              onChange={(e) => setNewCourse({ ...newCourse, duration: e.target.value })}
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.formActions}>
          <button type="submit" style={styles.primaryBtn}>+ Add Course</button>
        </div>
      </form>

      {/* Course Cards */}
      {courses.length === 0 ? (
        <div style={styles.emptyCard}>No courses available. Add your first course above.</div>
      ) : (
        <div style={styles.cardsGrid}>
          {courses.map((c) => (
            <div key={c.id} style={styles.card}>
              {/* Top Color Header */}
              <div style={{ ...styles.cardTop, background: c.color }}>
                <span style={styles.tagPill}>{c.tag}</span>
                <button
                  type="button"
                  onClick={() => deleteCourse(c.id)}
                  style={styles.iconDeleteBtn}
                  title="Delete course"
                >
                  ✕
                </button>
              </div>

              <div style={styles.cardBody}>
                <div>
                  <h3 style={styles.courseName}>{c.name}</h3>
                  <p style={styles.courseMeta}>
                    {c.level} · 👨‍🎓 {Number(c.students || 0).toLocaleString("en-IN")} Students Joined
                  </p>

                  <div style={styles.infoBox}>
                    <div>
                      <div style={styles.infoLabel}>Fees</div>
                      <div style={styles.feeText}>₹{Number(c.fees || 0).toLocaleString("en-IN")}</div>
                    </div>
                    <div style={{ textAlign: "right", maxWidth: "58%" }}>
                      <div style={styles.infoLabel}>Duration</div>
                      <div style={styles.durationText}>{c.duration}</div>
                    </div>
                  </div>

                  <div style={styles.topicsWrap}>
                    {c.topics.map((t) => (
                      <span key={t} style={styles.topicChip}>✓ {t}</span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/payments")}
                  style={styles.enrollBtn}
                >
                  Enroll Now → Add Payment
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Disclaimer */}
      <div style={styles.disclaimer}>
        ⚠️ <strong>Note:</strong> Educational purpose only. TradeMass is not a SEBI-registered Investment Adviser.
        No profit or return is guaranteed. Trading involves market risk.
      </div>
    </div>
  );
}

const styles = {
  page: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  title: { margin: 0, color: "#0a2a6b", fontSize: 24, fontWeight: 700 },
  subtitle: { margin: "4px 0 0", color: "#64748b", fontSize: 14 },
  countBadge: {
    background: "#0a2a6b",
    color: "#fff",
    padding: "6px 14px",
    borderRadius: 999,
    fontWeight: 700,
    fontSize: 13,
  },
  kpiRow: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 12,
  },
  kpiCard: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: "14px 16px",
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    color: "#64748b",
    letterSpacing: "0.04em",
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: 800,
    marginTop: 6,
    fontVariantNumeric: "tabular-nums",
  },
  noticeBanner: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "#f0fdf4",
    border: "1px solid #bbf7d0",
    color: "#166534",
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 500,
  },
  bannerClose: {
    background: "transparent",
    border: "none",
    color: "inherit",
    cursor: "pointer",
    fontWeight: 700,
  },
  formCard: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 18,
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
  },
  sectionTitle: { margin: "0 0 14px", color: "#0a2a6b", fontSize: 16, fontWeight: 700 },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 12,
  },
  field: { display: "flex", flexDirection: "column", gap: 5 },
  label: { fontSize: 12, fontWeight: 600, color: "#334155" },
  input: {
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    background: "#fff",
    color: "#0f172a",
  },
  formActions: { display: "flex", justifyContent: "flex-end", marginTop: 14 },
  primaryBtn: {
    background: "#0a2a6b",
    color: "#fff",
    border: "none",
    padding: "10px 20px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
  },
  cardsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: 16,
  },
  card: {
    display: "flex",
    flexDirection: "column",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    overflow: "hidden",
    background: "#fff",
    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.06)",
  },
  cardTop: {
    color: "#fff",
    padding: "12px 16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tagPill: {
    background: "#facc15",
    color: "#0f172a",
    fontSize: 11,
    fontWeight: 800,
    padding: "4px 10px",
    borderRadius: 999,
    letterSpacing: "0.02em",
  },
  iconDeleteBtn: {
    background: "rgba(255,255,255,0.22)",
    color: "#fff",
    border: "none",
    width: 28,
    height: 28,
    borderRadius: 6,
    cursor: "pointer",
    fontWeight: 700,
  },
  cardBody: {
    padding: 16,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    flex: 1,
    gap: 14,
  },
  courseName: { margin: "0 0 6px", color: "#0a2a6b", fontSize: 19, fontWeight: 700 },
  courseMeta: { margin: "0 0 12px", color: "#64748b", fontSize: 13 },
  infoBox: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    padding: "10px 12px",
    borderRadius: 8,
    marginBottom: 12,
    gap: 10,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  feeText: {
    fontSize: 20,
    fontWeight: 800,
    color: "#0a2a6b",
    fontVariantNumeric: "tabular-nums",
    marginTop: 2,
  },
  durationText: { fontSize: 12, fontWeight: 600, color: "#0f172a", marginTop: 2 },
  topicsWrap: { display: "flex", flexWrap: "wrap", gap: 6 },
  topicChip: {
    background: "#eff6ff",
    color: "#0a2a6b",
    fontSize: 12,
    fontWeight: 500,
    padding: "4px 9px",
    borderRadius: 999,
  },
  enrollBtn: {
    width: "100%",
    background: "#0a2a6b",
    color: "#fff",
    border: "none",
    padding: "11px 14px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
  },
  emptyCard: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 28,
    textAlign: "center",
    color: "#64748b",
    fontSize: 14,
  },
  disclaimer: {
    background: "#fffbeb",
    border: "1px solid #fde68a",
    borderRadius: 10,
    padding: "12px 14px",
    fontSize: 13,
    color: "#92400e",
  },
};

export default Courses;