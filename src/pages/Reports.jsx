import React, { useEffect, useState, useCallback } from "react";
import { billApi } from "../services/api";

function Reports() {
  const [bills, setBills] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const pick = (b, keys) => {
    for (const k of keys) {
      if (b[k] !== undefined && b[k] !== null && b[k] !== "") return b[k];
    }
    return undefined;
  };

  // Backend mattum dhaan unmai - stale localStorage overrides illa
  const fixBill = (b) => {
    const name =
      pick(b, ["customerName", "name", "studentName", "customer_name", "fullName"]) ||
      `Unknown (ID ${b.id ?? "?"})`;
    const mobile = pick(b, ["mobile", "phone", "phoneNumber", "contact"]) || "";
    const course = pick(b, ["course", "courseName", "course_name"]) || "Stock Market Trading";

    const amountFromBackend = Number(
      pick(b, ["amount", "total", "totalAmount", "totalFees", "fees", "billAmount"]) || 0
    );
    const paid = Number(pick(b, ["paidAmount", "paid", "amountPaid", "collected"]) || 0);

    let total = amountFromBackend;
    if (total === 0 && paid > 0) total = paid;

    const balance = Math.max(0, total - paid);
    const mode = pick(b, ["paymentMode", "mode", "paymentMethod"]) || "Unknown";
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
    } catch (err) {
      setBills([]);
      setErrorMsg(err?.response?.data?.message || err?.message || "Reports load panna mudiyala.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const today = new Date().toLocaleDateString("en-CA");
  const thisMonth = today.slice(0, 7);

  let filtered = [...bills];
  if (filter === "today") filtered = filtered.filter((b) => String(b.billDate || "").startsWith(today));
  if (filter === "month") filtered = filtered.filter((b) => String(b.billDate || "").startsWith(thisMonth));
  if (filter === "paid") filtered = filtered.filter((b) => b.status === "PAID");
  if (filter === "pending") filtered = filtered.filter((b) => b.status === "PENDING");

  const searchText = search.trim().toLowerCase();
  if (searchText) {
    filtered = filtered.filter(
      (b) =>
        String(b.customerName || "").toLowerCase().includes(searchText) ||
        String(b.mobile || "").includes(searchText) ||
        String(b.course || "").toLowerCase().includes(searchText)
    );
  }

  const totalFees = filtered.reduce((s, b) => s + Number(b.amount || 0), 0);
  const paidAmt = filtered.reduce((s, b) => s + Number(b.paidAmount || 0), 0);
  const pendingAmt = filtered.reduce((s, b) => s + Number(b.balanceAmount || 0), 0);
  const paidCount = filtered.filter((b) => b.status === "PAID").length;
  const collectionPct =
    totalFees > 0 ? Math.min(100, Math.round((paidAmt / totalFees) * 100)) : paidAmt > 0 ? 100 : 0;

  const courseWise = {};
  filtered.forEach((b) => {
    const c = b.course || "Stock Market Trading";
    if (!courseWise[c]) courseWise[c] = { count: 0, collected: 0, pending: 0, total: 0 };
    courseWise[c].count += 1;
    courseWise[c].collected += Number(b.paidAmount || 0);
    courseWise[c].pending += Number(b.balanceAmount || 0);
    courseWise[c].total += Number(b.amount || 0);
  });

  const modeWise = {};
  filtered.forEach((b) => {
    const m = b.paymentMode || "Unknown";
    modeWise[m] = (modeWise[m] || 0) + Number(b.paidAmount || 0);
  });

  const pendingList = filtered.filter((b) => Number(b.balanceAmount || 0) > 0);
  const hasUnknown = bills.some((b) => String(b.customerName).startsWith("Unknown"));

  const csvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  const exportCSV = () => {
    const header = ["ID", "Name", "Mobile", "Course", "Total", "Paid", "Balance", "Mode", "Status", "Date"].join(",");
    const rows = filtered.map((b) =>
      [
        b.id ?? "",
        b.customerName,
        b.mobile || "",
        b.course,
        b.amount,
        b.paidAmount,
        b.balanceAmount,
        b.paymentMode,
        b.status,
        b.billDate,
      ]
        .map(csvCell)
        .join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TradeMass-Report-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxCollected = Math.max(...Object.values(courseWise).map((c) => c.collected), 1);

  const del = async (id) => {
    if (!window.confirm("Delete this bill?")) return;
    setDeletingId(id);
    try {
      await billApi.delete(id);
      await load();
    } catch (e) {
      alert(e?.response?.data?.message || e.message);
    } finally {
      setDeletingId(null);
    }
  };

  const fmtINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;
  const filterLabels = {
    all: "All Time",
    today: "Today",
    month: "This Month",
    paid: "Paid",
    pending: "Pending",
  };

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header} className="no-print">
        <div>
          <h2 style={styles.title}>Reports — TradeMass</h2>
          <p style={styles.subtitle}>Revenue summaries, course breakdowns, pending follow-ups, and CSV export</p>
        </div>
        <div style={styles.headerActions}>
          <button type="button" onClick={load} disabled={loading} style={styles.secondaryBtn}>
            {loading ? "Loading..." : "🔄 Refresh"}
          </button>
          <button type="button" onClick={exportCSV} style={styles.btnGreen}>
            📥 Export CSV
          </button>
          <button type="button" onClick={() => window.print()} style={styles.btnBlue}>
            🖨️ Print
          </button>
        </div>
      </div>

      {errorMsg && (
        <div style={styles.errorBanner} className="no-print">
          <span>⚠️ {errorMsg}</span>
          <button type="button" onClick={load} style={styles.retryBtn}>
            Retry
          </button>
        </div>
      )}

      {/* Filter Pills & Search */}
      <div style={styles.filterBar} className="no-print">
        <div style={styles.pillGroup}>
          {Object.keys(filterLabels).map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                style={{
                  ...styles.filterPill,
                  background: active ? "#0a2a6b" : "#f1f5f9",
                  color: active ? "#fff" : "#0f172a",
                }}
              >
                {filterLabels[f]}
              </button>
            );
          })}
        </div>
        <input
          placeholder="🔍 Search student, mobile, or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.searchInput}
        />
      </div>

      {/* KPI Summary */}
      <div style={styles.kpiGrid}>
        <div style={{ ...styles.kpiCard, background: "linear-gradient(135deg, #0a2a6b 0%, #16449e 100%)", color: "#fff" }}>
          <div style={{ ...styles.kpiLabel, color: "rgba(255,255,255,0.85)" }}>Total Course Fees</div>
          <div style={styles.kpiValue}>{fmtINR(totalFees)}</div>
          <div style={{ ...styles.kpiMeta, color: "rgba(255,255,255,0.8)" }}>{filtered.length} Bills</div>
        </div>

        <div style={{ ...styles.kpiCard, background: "#f0fdf4", borderColor: "#bbf7d0" }}>
          <div style={{ ...styles.kpiLabel, color: "#15803d" }}>Collected (Paid)</div>
          <div style={{ ...styles.kpiValue, color: "#14532d" }}>{fmtINR(paidAmt)}</div>
          <div style={{ ...styles.kpiMeta, color: "#166534" }}>{paidCount} Paid Bills</div>
        </div>

        <div style={{ ...styles.kpiCard, background: "#fef2f2", borderColor: "#fecaca" }}>
          <div style={{ ...styles.kpiLabel, color: "#b91c1c" }}>Pending Balance</div>
          <div style={{ ...styles.kpiValue, color: "#7f1d1d" }}>{fmtINR(pendingAmt)}</div>
          <div style={{ ...styles.kpiMeta, color: "#991b1b" }}>{pendingList.length} Students Pending</div>
        </div>

        <div style={{ ...styles.kpiCard, background: "#eff6ff", borderColor: "#bfdbfe" }}>
          <div style={{ ...styles.kpiLabel, color: "#1d4ed8" }}>Collection Rate</div>
          <div style={{ ...styles.kpiValue, color: "#0a2a6b" }}>{collectionPct}%</div>
          <div style={styles.progressTrack}>
            <div style={{ ...styles.progressFill, width: `${collectionPct}%` }} />
          </div>
        </div>
      </div>

      {/* Breakdowns */}
      <div style={styles.breakdownGrid}>
        <section style={styles.panel}>
          <h3 style={styles.panelTitle}>📚 Course-wise Collection</h3>
          {loading ? (
            <div style={styles.mutedText}>Loading breakdown...</div>
          ) : Object.keys(courseWise).length === 0 ? (
            <div style={styles.mutedText}>No data for selected filter.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {Object.entries(courseWise).map(([course, d]) => (
                <div key={course}>
                  <div style={styles.courseRowTop}>
                    <strong style={{ color: "#0f172a" }}>{course}</strong>
                    <span style={styles.courseStats}>
                      {fmtINR(d.collected)} · {d.count} students · Total {fmtINR(d.total)}
                    </span>
                  </div>
                  <div style={styles.barTrack}>
                    <div
                      style={{
                        ...styles.barFill,
                        width: `${Math.min(100, (d.collected / maxCollected) * 100)}%`,
                      }}
                    />
                  </div>
                  {d.pending > 0 && (
                    <div style={styles.coursePending}>Pending: {fmtINR(d.pending)}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={styles.panel}>
          <h3 style={styles.panelTitle}>💳 Payment Mode-wise</h3>
          {loading ? (
            <div style={styles.mutedText}>Loading modes...</div>
          ) : Object.keys(modeWise).length === 0 ? (
            <div style={styles.mutedText}>No data for selected filter.</div>
          ) : (
            <div>
              {Object.entries(modeWise).map(([mode, amt]) => (
                <div key={mode} style={styles.modeRow}>
                  <span style={{ color: "#334155", fontWeight: 500 }}>{mode}</span>
                  <strong style={{ fontVariantNumeric: "tabular-nums" }}>{fmtINR(amt)}</strong>
                </div>
              ))}
              <div style={styles.modeTotal}>
                <span>Total Collected</span>
                <span style={{ fontVariantNumeric: "tabular-nums" }}>{fmtINR(paidAmt)}</span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Pending Follow-Up Table */}
      <section style={styles.panel}>
        <div style={styles.panelHeader}>
          <h3 style={{ ...styles.panelTitle, color: "#991b1b" }}>
            ⏳ Pending Payments — Follow Up List
          </h3>
          <span style={styles.pendingPill}>{pendingList.length}</span>
        </div>

        {loading ? (
          <div style={styles.mutedText}>Loading pending bills...</div>
        ) : pendingList.length === 0 ? (
          <div style={{ color: "#15803d", fontWeight: 700, padding: "6px 0" }}>
            🎉 No pending! Ellaam full collected.
          </div>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.pendingTh}>Name</th>
                  <th style={styles.pendingTh}>Mobile</th>
                  <th style={styles.pendingTh}>Course</th>
                  <th style={{ ...styles.pendingTh, textAlign: "right" }}>Total</th>
                  <th style={{ ...styles.pendingTh, textAlign: "right" }}>Paid</th>
                  <th style={{ ...styles.pendingTh, textAlign: "right" }}>Balance Due</th>
                </tr>
              </thead>
              <tbody>
                {pendingList.map((b, idx) => (
                  <tr key={b.id ?? `pending-${idx}`} style={styles.tr}>
                    <td style={{ ...styles.td, fontWeight: 700 }}>{b.customerName}</td>
                    <td style={styles.td}>{b.mobile || "-"}</td>
                    <td style={styles.td}>{b.course}</td>
                    <td style={{ ...styles.td, ...styles.num }}>{fmtINR(b.amount)}</td>
                    <td style={{ ...styles.td, ...styles.num, color: "#15803d" }}>{fmtINR(b.paidAmount)}</td>
                    <td style={{ ...styles.td, ...styles.num, color: "#dc2626", fontWeight: 700 }}>
                      {fmtINR(b.balanceAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* All Bills Table */}
      <section style={styles.panel}>
        <div style={styles.panelHeader}>
          <h3 style={styles.panelTitle}>📋 All Bills</h3>
          <span style={styles.countChip}>{filtered.length}</span>
        </div>

        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Course</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Total</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Paid</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Balance</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Date</th>
                <th style={styles.th} aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" style={styles.emptyCell}>
                    Loading bills from backend...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="9" style={styles.emptyCell}>
                    No bills match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((b, idx) => {
                  const isUnknown = String(b.customerName).startsWith("Unknown");
                  const isPaid = b.status === "PAID";
                  return (
                    <tr key={b.id ?? `bill-${idx}`} style={styles.tr}>
                      <td style={styles.td}>{b.id ?? "-"}</td>
                      <td style={{ ...styles.td, fontWeight: 700, color: isUnknown ? "#dc2626" : "#0f172a" }}>
                        {b.customerName}
                      </td>
                      <td style={styles.td}>{b.course}</td>
                      <td style={{ ...styles.td, ...styles.num }}>{fmtINR(b.amount)}</td>
                      <td style={{ ...styles.td, ...styles.num, color: "#15803d" }}>{fmtINR(b.paidAmount)}</td>
                      <td
                        style={{
                          ...styles.td,
                          ...styles.num,
                          fontWeight: 700,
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
                      <td style={{ ...styles.td, whiteSpace: "nowrap" }}>{b.billDate || "-"}</td>
                      <td style={{ ...styles.td, textAlign: "right" }}>
                        {isUnknown && (
                          <button
                            type="button"
                            onClick={() => del(b.id)}
                            disabled={deletingId === b.id}
                            style={styles.delBtn}
                          >
                            {deletingId === b.id ? "..." : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {hasUnknown && (
          <div style={styles.warnBox}>
            <strong>Unknown bill detected:</strong> Backend-la Name save aagala. Delete panni Payments-la pudhusa create pannunga.
          </div>
        )}
      </section>

      <style>{`
        @media print {
          .no-print { display: none !important; }
        }
      `}</style>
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
  headerActions: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
  secondaryBtn: {
    background: "#fff",
    color: "#0a2a6b",
    border: "1px solid #cbd5e1",
    padding: "9px 14px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13.5,
  },
  btnGreen: {
    background: "#16a34a",
    color: "#fff",
    border: "none",
    padding: "9px 16px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13.5,
  },
  btnBlue: {
    background: "#0a2a6b",
    color: "#fff",
    border: "none",
    padding: "9px 16px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13.5,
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
  retryBtn: {
    background: "#991b1b",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "5px 10px",
    cursor: "pointer",
    fontWeight: 600,
  },
  filterBar: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
    alignItems: "center",
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: 10,
  },
  pillGroup: { display: "flex", gap: 6, flexWrap: "wrap" },
  filterPill: {
    padding: "7px 14px",
    borderRadius: 999,
    border: "none",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13,
  },
  searchInput: {
    flex: "1 1 220px",
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    fontSize: 13.5,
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
  kpiValue: { fontSize: 25, fontWeight: 800, marginTop: 8, fontVariantNumeric: "tabular-nums" },
  kpiMeta: { fontSize: 12, marginTop: 6 },
  progressTrack: {
    height: 7,
    background: "#bfdbfe",
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 10,
  },
  progressFill: { height: "100%", background: "#0a2a6b", borderRadius: 999 },
  breakdownGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 16,
  },
  panel: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 18,
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
  },
  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  panelTitle: { margin: "0 0 14px", color: "#0a2a6b", fontSize: 16.5, fontWeight: 700 },
  countChip: {
    background: "#0a2a6b",
    color: "#fff",
    borderRadius: 999,
    padding: "2px 10px",
    fontSize: 12,
    fontWeight: 700,
  },
  pendingPill: {
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: 999,
    padding: "2px 10px",
    fontSize: 12,
    fontWeight: 800,
  },
  courseRowTop: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
    fontSize: 13.5,
  },
  courseStats: { color: "#475569", fontVariantNumeric: "tabular-nums" },
  barTrack: {
    background: "#e2e8f0",
    height: 9,
    borderRadius: 999,
    marginTop: 6,
    overflow: "hidden",
  },
  barFill: { background: "#0a2a6b", height: "100%", borderRadius: 999 },
  coursePending: { fontSize: 12, color: "#dc2626", fontWeight: 600, marginTop: 4 },
  modeRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "10px 0",
    borderBottom: "1px solid #f1f5f9",
    fontSize: 14,
  },
  modeTotal: {
    display: "flex",
    justifyContent: "space-between",
    padding: "12px 0 4px",
    fontWeight: 800,
    color: "#0a2a6b",
    borderTop: "2px solid #0a2a6b",
    marginTop: 8,
    fontSize: 14.5,
  },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 680 },
  th: {
    padding: "11px 10px",
    textAlign: "left",
    fontSize: 12,
    fontWeight: 700,
    background: "#0a2a6b",
    color: "#fff",
    whiteSpace: "nowrap",
  },
  pendingTh: {
    padding: "11px 10px",
    textAlign: "left",
    fontSize: 12,
    fontWeight: 700,
    background: "#fef2f2",
    color: "#991b1b",
    borderBottom: "1px solid #fecaca",
    whiteSpace: "nowrap",
  },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "10.5px 10px", fontSize: 13.5, verticalAlign: "middle" },
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
  badge: {
    display: "inline-block",
    padding: "3px 9px",
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 700,
  },
  delBtn: {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    padding: "5px 10px",
    borderRadius: 6,
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 600,
  },
  emptyCell: { textAlign: "center", padding: 24, color: "#64748b", fontSize: 14 },
  mutedText: { color: "#64748b", fontSize: 13.5 },
  warnBox: {
    background: "#fef2f2",
    border: "1px solid #fecaca",
    padding: 12,
    borderRadius: 8,
    fontSize: 13,
    color: "#991b1b",
    marginTop: 14,
  },
};

export default Reports;