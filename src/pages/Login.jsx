import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const DEFAULT_LOCAL_URL = "http://127.0.0.1:8080";
const DEFAULT_PROD_URL = "https://trademass-backend-java1.onrender.com";

const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? DEFAULT_LOCAL_URL : DEFAULT_PROD_URL);

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [logoOk, setLogoOk] = useState(true);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg("Email & Password enter pannunga.");
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
        signal: controller.signal,
      });

      const rawText = await res.text();
      let data = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { message: rawText };
        }
      }

      if (!res.ok) {
        throw new Error(data.message || `Login failed (HTTP ${res.status})`);
      }

      localStorage.setItem("token", data.token || "trademass-token");
      localStorage.setItem(
        "user",
        JSON.stringify(data.user || { name: "Admin", email: cleanEmail })
      );
      navigate("/dashboard");
    } catch (err) {
      // Local/demo fallback when backend auth endpoint is unavailable or timed out
      if (cleanEmail === "admin@trademass.com" && password === "admin123") {
        localStorage.setItem("token", "trademass-token");
        localStorage.setItem(
          "user",
          JSON.stringify({ name: "Admin", email: cleanEmail })
        );
        navigate("/dashboard");
        return;
      }

      const reason =
        err.name === "AbortError"
          ? `Backend timeout (${API_URL} respond pannala).`
          : err.message || "Unable to reach server.";
      setErrorMsg(`${reason} Demo: admin@trademass.com / admin123`);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brandBlock}>
          {logoOk && (
            <img
              src="/logo.png"
              alt="TradeMass Logo"
              style={styles.logo}
              onError={() => setLogoOk(false)}
            />
          )}
          <h1 style={styles.brandTitle}>
            Trade<span style={styles.brandAccent}>Mass</span>
          </h1>
          <p style={styles.brandSub}>Trading &amp; Wealth Academy · Billing System</p>
          <div style={styles.accentBar} />
        </div>

        <h2 style={styles.heading}>Admin Login</h2>

        {errorMsg && (
          <div style={styles.errorBox} role="alert">
            <span>⚠️ {errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              placeholder="Gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <div style={styles.passRow}>
              <input
                type={showPass ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                style={{ ...styles.input, flex: 1 }}
              />
              <button
                type="button"
                onClick={() => setShowPass((prev) => !prev)}
                style={styles.eyeBtn}
                aria-label={showPass ? "Hide password" : "Show password"}
              >
                {showPass ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? "Checking..." : "Login →"}
          </button>
        </form>

        <div style={styles.metaRow}>
          <span>API: {API_URL}</span>
        </div>

        <p style={styles.disclaimer}>
          Educational purpose only. TradeMass is not a SEBI-registered Adviser.
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #071d4a 0%, #0a2a6b 55%, #16449e 100%)",
    padding: 18,
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    background: "#fff",
    padding: 30,
    borderRadius: 16,
    border: "1px solid #e2e8f0",
    boxShadow: "0 20px 45px rgba(2, 6, 23, 0.35)",
  },
  brandBlock: { textAlign: "center", marginBottom: 20 },
  logo: {
    width: 56,
    height: 56,
    objectFit: "cover",
    borderRadius: 12,
    marginBottom: 8,
  },
  brandTitle: { margin: 0, fontSize: 34, fontWeight: 900, color: "#0a2a6b", letterSpacing: "-0.02em" },
  brandAccent: { color: "#f59e0b" },
  brandSub: { margin: "5px 0 0", color: "#64748b", fontSize: 13, fontWeight: 500 },
  accentBar: {
    height: 4,
    background: "#f59e0b",
    borderRadius: 999,
    margin: "12px auto 0",
    width: 96,
  },
  heading: {
    textAlign: "center",
    margin: "0 0 16px",
    fontSize: 19,
    fontWeight: 700,
    color: "#0f172a",
  },
  errorBox: {
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    padding: "10px 12px",
    borderRadius: 10,
    fontSize: 12.5,
    lineHeight: 1.45,
    marginBottom: 14,
  },
  form: { display: "flex", flexDirection: "column", gap: 14 },
  field: { display: "flex", flexDirection: "column", gap: 5 },
  label: { fontSize: 12, fontWeight: 700, color: "#334155" },
  input: {
    padding: "11px 13px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    width: "100%",
    boxSizing: "border-box",
    color: "#0f172a",
    background: "#fff",
  },
  passRow: { display: "flex", gap: 8, alignItems: "center" },
  eyeBtn: {
    padding: "10px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: 10,
    background: "#f8fafc",
    cursor: "pointer",
    fontSize: 15,
  },
  submitBtn: {
    marginTop: 4,
    padding: "12px 16px",
    background: "#0a2a6b",
    color: "#fff",
    border: "none",
    borderRadius: 10,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 15,
  },
  metaRow: {
    marginTop: 14,
    textAlign: "center",
    fontSize: 11.5,
    color: "#64748b",
    wordBreak: "break-all",
  },
  disclaimer: {
    textAlign: "center",
    fontSize: 11,
    color: "#94a3b8",
    margin: "12px 0 0",
    lineHeight: 1.45,
  },
};

export default Login;