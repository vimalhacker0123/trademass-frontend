import React from "react";
import { NavLink } from "react-router-dom";

const MENUS = [
  { to: "/dashboard", label: "Dashboard", icon: "📊" },
  { to: "/students", label: "Students", icon: "👨‍🎓" },
  { to: "/courses", label: "Courses", icon: "📚" },
  { to: "/payments", label: "Payments", icon: "💰" },
  { to: "/receipts", label: "Receipts", icon: "🧾" },
  { to: "/reports", label: "Reports", icon: "📈" },
];

function Sidebar() {
  return (
    <aside style={styles.sidebar} className="no-print" aria-label="Sidebar">
      <div style={styles.sectionLabel}>Menu</div>

      <nav style={styles.nav} aria-label="Main navigation">
        {MENUS.map((m) => (
          <NavLink
            key={m.to}
            to={m.to}
            style={({ isActive }) => ({
              ...styles.link,
              color: isActive ? "#fff" : "#334155",
              background: isActive
                ? "linear-gradient(135deg, #0a2a6b 0%, #16449e 100%)"
                : "transparent",
              fontWeight: isActive ? 700 : 500,
              boxShadow: isActive ? "0 4px 10px rgba(10, 42, 107, 0.22)" : "none",
            })}
          >
            <span style={styles.icon} aria-hidden="true">
              {m.icon}
            </span>
            <span>{m.label}</span>
          </NavLink>
        ))}
      </nav>

      <div style={styles.tipCard}>
        <div style={styles.tipTitle}>💡 TradeMass Tip</div>
        <p style={styles.tipText}>
          Pending payment irundha Reports-la paathu follow-up pannunga.
        </p>
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    width: 224,
    background: "#f8fafc",
    borderRight: "1px solid #e2e8f0",
    padding: "14px 10px 18px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    alignSelf: "stretch",
    gap: 14,
    flexShrink: 0,
    fontFamily: "system-ui, -apple-system, sans-serif",
    boxSizing: "border-box",
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: 800,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: "#64748b",
    padding: "0 10px",
  },
  nav: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  link: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 14px",
    borderRadius: 10,
    textDecoration: "none",
    fontSize: 14,
    lineHeight: 1.2,
    transition: "background 0.15s ease, color 0.15s ease",
  },
  icon: {
    fontSize: 16,
    lineHeight: 1,
    width: 20,
    textAlign: "center",
  },
  tipCard: {
    marginTop: 6,
    background: "#fffbeb",
    border: "1px solid #fde68a",
    borderRadius: 10,
    padding: "12px",
    fontSize: 12,
    color: "#92400e",
    lineHeight: 1.5,
  },
  tipTitle: {
    fontWeight: 800,
    marginBottom: 4,
    color: "#78350f",
  },
  tipText: {
    margin: 0,
  },
};

export default Sidebar;