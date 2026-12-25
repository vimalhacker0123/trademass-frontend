import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const [logoOk, setLogoOk] = useState(true);

  let userName = "Admin";
  try {
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.name) userName = parsed.name;
    }
  } catch {
    userName = "Admin";
  }

  const logout = () => {
    if (window.confirm("Logout pannalama?")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login");
    }
  };

  return (
    <header style={styles.header} className="no-print">
      <div style={styles.inner}>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          style={styles.brandBtn}
          aria-label="Go to Dashboard"
        >
          {logoOk && (
            <img
              src="/logo.png"
              alt="TradeMass Logo"
              style={styles.logo}
              onError={() => setLogoOk(false)}
            />
          )}
          <span style={styles.brandText}>
            Trade<span style={styles.brandAccent}>Mass</span> Billing
          </span>
          <span aria-hidden="true" style={styles.cardIcon}>
            💳
          </span>
        </button>

        <div style={styles.actions}>
          <span style={styles.userPill} title="Signed-in account">
            <span aria-hidden="true">👨‍💼</span>
            <span>{userName}</span>
          </span>
          <button type="button" onClick={logout} style={styles.logoutBtn}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

const styles = {
  header: {
    background: "linear-gradient(135deg, #071d4a 0%, #0a2a6b 60%, #16449e 100%)",
    color: "#fff",
    position: "sticky",
    top: 0,
    zIndex: 100,
    boxShadow: "0 4px 14px rgba(2, 6, 23, 0.22)",
    borderBottom: "2px solid rgba(245, 158, 11, 0.65)",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  inner: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 20px",
    gap: 12,
    flexWrap: "wrap",
  },
  brandBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: 10,
    background: "transparent",
    border: "none",
    padding: 0,
    color: "#fff",
    cursor: "pointer",
  },
  logo: {
    width: 32,
    height: 32,
    objectFit: "cover",
    borderRadius: 8,
    background: "#fff",
  },
  brandText: {
    fontSize: 20,
    fontWeight: 800,
    letterSpacing: "-0.01em",
  },
  brandAccent: {
    color: "#facc15",
  },
  cardIcon: {
    fontSize: 18,
    lineHeight: 1,
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  userPill: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    background: "rgba(255, 255, 255, 0.14)",
    border: "1px solid rgba(255, 255, 255, 0.2)",
    padding: "6px 12px",
    borderRadius: 999,
    fontSize: 13,
    fontWeight: 600,
    whiteSpace: "nowrap",
  },
  logoutBtn: {
    padding: "7px 15px",
    cursor: "pointer",
    background: "#fff",
    color: "#0a2a6b",
    border: "none",
    borderRadius: 8,
    fontWeight: 700,
    fontSize: 13,
    whiteSpace: "nowrap",
  },
};

export default Navbar;