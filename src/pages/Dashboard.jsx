import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { billApi } from "../services/api";

function Dashboard() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const pick = (b, keys) => {
    for (const k of keys) {
      if (b[k] !== undefined && b[k] !== null && b[k] !== "") return b[k];
    }
    return undefined;
  };

  // NO localStorage - Backend mattum dhaan unmai
  const fixBill = (b) => {
    const name =
      pick(b, ["customerName", "name", "studentName", "customer_name", "fullName"]) ||
      `Unknown (ID ${b.id ?? "?"})`;
    const mobile = pick(b, ["mobile", "phone", "phoneNumber", "contact"]) || "";
    const course = pick(b, ["course", "courseName"]) || "Stock Market Trading";
    const total = Number(
      pick(b, ["amount", "total", "totalAmount", "totalFees", "fees", "billAmount"]) || 0
    );
    const paid = Number(pick(b, ["paidAmount", "paid", "amountPaid", "collected"]) || 0);
    const balance = Math.max(0, total - paid);
    const mode = pick(b, ["paymentMode", "mode", "paymentMethod"]) || "-";
    const date = pick(b, ["billDate", "date", "paymentDate", "createdAt", "dueDate"]) || "";
    const status = b.status
      ? String(b.status).toUpperCase()
      : balance <= 0 && total > 0
      ? "PAID"
      : "PENDING";

    return {
      ...b,
      customerName: name,
      name,
      mobile,
      course,
      amount: total,
      paidAmount: paid,
      balanceAmount: balance,
      paymentMode: mode,
      status,
      billDate: date,
    };
  };

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await billApi.getAll();
      const list = Array.isArray(res.data) ? res.data : [];
      setBills(list.map(fixBill));
    } catch (e) {
      setBills([]);
      setErrorMsg(e?.response?.data?.message || e?.message || "Backend-la irundhu data load panna mudiyala.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const deleteBill = async (id) => {
    if (!window.confirm(`ID ${id} bill-a delete pannalama?`)) return;
    setDeletingId(id);
    try {
      await billApi.delete(id);
      await load();
    } catch (e) {
      alert(e?.response?.data?.message || e.message || "Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  // DATE FIX: toISOString vendaam, Local Date dhaan
  const now = new Date();
  const todayStr = now.toLocaleDateString("en-CA");
  const todayDisplay = now.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const totalFees = bills.reduce((s, b) => s + Number(b.amount || 0), 0);
  const totalCollected = bills.reduce((s, b) => s + Number(b.paidAmount || 0), 0);
  const totalPending = bills.reduce((s, b) => s + Number(b.balanceAmount || 0), 0);
  const paidCount = bills.filter((b) => b.status === "PAID").length;
  const pendingList = bills.filter((b) => Number(b.balanceAmount || 0) > 0);
  const todayBills = bills.filter((b) => String(b.billDate || "").startsWith(todayStr));
  const todayCollected = todayBills.reduce((s, b) => s + Number(b.paidAmount || 0), 0);
  const recentBills = [...bills].slice(-5).reverse();
  const collectionPct = totalFees > 0 ? Math.min(100, Math.round((totalCollected / totalFees) * 100)) : 0;
  const hasUnknownBills = bills.some((b) => String(b.customerName).startsWith("Unknown"));

  const fmtINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Dashboard — TradeMass</h2>
          <p style={styles.subtitle}>Welcome back, Admin · {todayDisplay}</p>
        </div>
        <div style={styles.headerActions}>
          <button type="button" onClick={load} style={styles.secondaryBtn} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
          <Link to="/payments" style={styles.primaryBtn}>
            + New Payment
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div style={styles.errorBanner}>
          <span>⚠️ {errorMsg}</span>
          <button type="button" onClick={load} style={styles.inlineRetry}>
            Retry
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div style={styles.kpiGrid}>
        <div style={{ ...styles.kpiCard, background: "linear-gradient(135deg, #0a2a6b 0%, #16449e 100%)", color: "#fff" }}>
          <div style={{ ...styles.kpiLabel, color: "rgba(255,255,255,0.85)" }}>Total Collected</div>
          <div style={styles.kpiValue}>{fmtINR(totalCollected)}</div>
          <div style={{ ...styles.kpiMeta, color: "rgba(255,255,255,0.8)" }}>Total Fees: {fmtINR(totalFees)}</div>
        </div>

        <div style={{ ...styles.kpiCard, background: "#f0fdf4", borderColor: "#bbf7d0" }}>
          <div style={{ ...styles.kpiLabel, color: "#15803d" }}>Paid Bills</div>
          <div style={{ ...styles.kpiValue, color: "#14532d" }}>
            {paidCount} <span style={{ fontSize: 16, fontWeight: 600 }}>/ {bills.length}</span>
          </div>
          <div style={styles.progressTrack}>
            <div style={{ ...styles.progressFill, width: `${collectionPct}%` }} />
          </div>
          <div style={{ ...styles.kpiMeta, color: "#166534" }}>{collectionPct}% collected</div>
        </div>

        <div style={{ ...styles.kpiCard, background: "#fef2f2", borderColor: "#fecaca" }}>
          <div style={{ ...styles.kpiLabel, color: "#b91c1c" }}>Pending Balance</div>
          <div style={{ ...styles.kpiValue, color: "#7f1d1d" }}>{fmtINR(totalPending)}</div>
          <div style={{ ...styles.kpiMeta, color: "#991b1b" }}>{pendingList.length} Students Pending</div>
        </div>

        <div style={{ ...styles.kpiCard, background: "#eff6ff", borderColor: "#bfdbfe" }}>
          <div style={{ ...styles.kpiLabel, color: "#1d4ed8" }}>Today Collection</div>
          <div style={{ ...styles.kpiValue, color: "#0a2a6b" }}>{fmtINR(todayCollected)}</div>
          <div style={{ ...styles.kpiMeta, color: "#1e40af" }}>{todayBills.length} Bills Today</div>
        </div>
      </div>

      {/* Quick Navigation */}
      <div style={styles.navStrip}>
        <Link to="/students" style={styles.navChip}>👤 Add Student</Link>
        <Link to="/courses" style={styles.navChip}>📚 View Courses</Link>
        <Link to="/payments" style={styles.navChip}>💳 New Payment</Link>
        <Link to="/receipts" style={styles.navChip}>🧾 Print Receipt</Link>
        <Link to="/reports" style={styles.navChip}>📊 Full Reports</Link>
      </div>

      {/* Main Content */}
      <div style={styles.mainGrid}>
        {/* Recent Bills */}
        <section style={styles.panel}>
          <div style={styles.panelHeader}>
            <h3 style={styles.panelTitle}>Recent Bills</h3>
            <Link to="/payments" style={styles.panelLink}>
              View All →
            </Link>
          </div>

          {loading ? (
            <div style={styles.emptyState}>Loading bills from backend...</div>
          ) : recentBills.length === 0 ? (
            <div style={styles.emptyState}>
              No bills found — <Link to="/payments" style={styles.panelLink}>Payments</Link>-la pudhu bill create pannunga.
            </div>
          ) : (
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Course</th>
                    <th style={{ ...styles.th, textAlign: "right" }}>Total</th>
                    <th style={{ ...styles.th, textAlign: "right" }}>Paid</th>
                    <th style={{ ...styles.th, textAlign: "right" }}>Balance</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th} aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {recentBills.map((b, idx) => {
                    const isUnknown = String(b.customerName).startsWith("Unknown");
                    const isPaid = b.status === "PAID";
                    return (
                      <tr key={b.id ?? `row-${idx}`} style={styles.tr}>
                        <td style={{ ...styles.td, fontWeight: 600, color: isUnknown ? "#dc2626" : "#0f172a" }}>
                          {b.customerName}
                        </td>
                        <td style={{ ...styles.td, color: "#475569" }}>{b.course}</td>
                        <td style={{ ...styles.td, ...styles.num }}>{fmtINR(b.amount)}</td>
                        <td style={{ ...styles.td, ...styles.num, color: "#15803d" }}>{fmtINR(b.paidAmount)}</td>
                        <td
                          style={{
                            ...styles.td,
                            ...styles.num,
                            fontWeight: 600,
                            color: b.balanceAmount > 0 ? "#dc2626" : "#15803d",
                          }}
                        >
                          {fmtINR(b.balanceAmount)}
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              ...styles.badge,
                              background: isPaid ? "#dcfce7" : "#fee2e2",
                              color: isPaid ? "#166534" : "#991b1b",
                            }}
                          >
                            {isPaid ? "PAID" : "PENDING"}
                          </span>
                        </td>
                        <td style={{ ...styles.td, textAlign: "right" }}>
                          {isUnknown && (
                            <button
                              type="button"
                              onClick={() => deleteBill(b.id)}
                              disabled={deletingId === b.id}
                              style={styles.deleteBtn}
                            >
                              {deletingId === b.id ? "..." : "Delete"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {hasUnknownBills && (
            <div style={styles.warnBox}>
              <strong>Unknown bill detected:</strong> Backend-la customer name save aagala. Delete panni Payments-la pudhusa create pannunga.
            </div>
          )}
        </section>

        {/* Pending Follow-up */}
        <aside style={styles.sidePanel}>
          <div style={styles.panelHeader}>
            <h3 style={{ ...styles.panelTitle, color: "#9a3412" }}>Pending Follow-Up</h3>
            <span style={styles.countPill}>{pendingList.length}</span>
          </div>

          {loading ? (
            <div style={styles.emptyState}>Loading...</div>
          ) : pendingList.length === 0 ? (
            <div style={{ color: "#15803d", fontWeight: 600, padding: "12px 0" }}>
              🎉 No pending dues — Ellaam collected.
            </div>
          ) : (
            <div style={styles.followList}>
              {pendingList.slice(0, 5).map((b, idx) => (
                <div key={b.id ?? `pending-${idx}`} style={styles.followRow}>
                  <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{b.customerName}</div>
                    {b.mobile && <div style={{ fontSize: 12, color: "#64748b" }}>{b.mobile}</div>}
                  </div>
                  <div style={{ fontWeight: 700, color: "#dc2626", fontVariantNumeric: "tabular-nums" }}>
                    {fmtINR(b.balanceAmount)}
                  </div>
                </div>
              ))}
            </div>
          )}

          <Link to="/reports" style={styles.sideFooterBtn}>
            View All Pending →
          </Link>
        </aside>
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
    gap: 12,
  },
  title: { margin: 0, color: "#0a2a6b", fontSize: 24, fontWeight: 700 },
  subtitle: { margin: "4px 0 0", color: "#64748b", fontSize: 14 },
  headerActions: { display: "flex", gap: 8, alignItems: "center" },
  primaryBtn: {
    background: "#0a2a6b",
    color: "#fff",
    padding: "10px 16px",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: 600,
    fontSize: 14,
  },
  secondaryBtn: {
    background: "#fff",
    color: "#0f172a",
    border: "1px solid #cbd5e1",
    padding: "10px 14px",
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer",
  },
  errorBanner: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 14,
  },
  inlineRetry: {
    background: "#991b1b",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "5px 10px",
    cursor: "pointer",
    fontWeight: 600,
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: 14,
  },
  kpiCard: {
    padding: 18,
    borderRadius: 12,
    border: "1px solid #e2e8f0",
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.05)",
  },
  kpiLabel: { fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" },
  kpiValue: { fontSize: 26, fontWeight: 800, marginTop: 8, fontVariantNumeric: "tabular-nums" },
  kpiMeta: { fontSize: 12, marginTop: 6 },
  progressTrack: {
    height: 6,
    background: "#bbf7d0",
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 10,
  },
  progressFill: { height: "100%", background: "#16a34a", borderRadius: 999 },
  navStrip: { display: "flex", gap: 8, flexWrap: "wrap" },
  navChip: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    padding: "8px 13px",
    borderRadius: 8,
    textDecoration: "none",
    color: "#0a2a6b",
    fontWeight: 600,
    fontSize: 13,
  },
  mainGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 2fr) minmax(280px, 1fr)",
    gap: 16,
    alignItems: "start",
  },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 18,
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
  },
  sidePanel: {
    background: "#fffaf5",
    border: "1px solid #fed7aa",
    borderRadius: 12,
    padding: 18,
  },
  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  panelTitle: { margin: 0, color: "#0a2a6b", fontSize: 17, fontWeight: 700 },
  panelLink: { color: "#0a2a6b", fontWeight: 600, textDecoration: "none", fontSize: 13 },
  countPill: {
    background: "#ffedd5",
    color: "#9a3412",
    fontWeight: 700,
    fontSize: 12,
    padding: "2px 8px",
    borderRadius: 999,
  },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 560 },
  th: {
    padding: "10px 12px",
    textAlign: "left",
    fontSize: 12,
    fontWeight: 700,
    color: "#475569",
    background: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
  },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "11px 12px", fontSize: 14, verticalAlign: "middle" },
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
  badge: {
    display: "inline-block",
    padding: "3px 9px",
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "0.03em",
  },
  deleteBtn: {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    padding: "5px 10px",
    borderRadius: 6,
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 600,
  },
  warnBox: {
    background: "#fef2f2",
    border: "1px solid #fecaca",
    padding: 12,
    borderRadius: 8,
    fontSize: 13,
    color: "#991b1b",
    marginTop: 14,
  },
  followList: { display: "flex", flexDirection: "column" },
  followRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 0",
    borderBottom: "1px solid #ffedd5",
    fontSize: 14,
  },
  sideFooterBtn: {
    display: "block",
    textAlign: "center",
    marginTop: 14,
    background: "#fff",
    border: "1px solid #fed7aa",
    padding: 9,
    borderRadius: 8,
    color: "#9a3412",
    fontWeight: 700,
    textDecoration: "none",
    fontSize: 13,
  },
  emptyState: { padding: "24px 8px", textAlign: "center", color: "#64748b", fontSize: 14 },
};

export default Dashboard;