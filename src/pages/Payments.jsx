import React, { useEffect, useState, useCallback } from "react";
import { billApi } from "../services/api";

function Payments() {
  const [bills, setBills] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Connecting to backend...");
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [form, setForm] = useState({
    customerName: "",
    mobile: "",
    district: "",
    course: "Forex Trading - Gold",
    duration: "7 Days Live online class - 1 Month Practice",
    amount: 30000,
    paidAmount: "",
    paymentMode: "UPI - Phone pe",
    transactionId: "",
    paymentDate: new Date().toLocaleDateString("en-CA"),
  });

  const pick = (b, keys) => {
    for (const k of keys) {
      if (b[k] !== undefined && b[k] !== null && b[k] !== "") return b[k];
    }
    return undefined;
  };

  // NO localStorage - Backend mattum
  const fixBill = (b) => {
    const name = pick(b, ["customerName", "name", "studentName", "customer_name", "fullName"]) || "";
    const mobile = pick(b, ["mobile", "phone", "phoneNumber", "contact"]) || "";
    const course = pick(b, ["course", "courseName"]) || "Forex Trading - Gold";
    const total = Number(pick(b, ["amount", "total", "totalAmount", "totalFees", "fees", "billAmount"]) || 0);
    const paid = Number(pick(b, ["paidAmount", "paid", "amountPaid", "collected"]) || 0);
    const balance = Math.max(0, total - paid);
    const mode = pick(b, ["paymentMode", "mode", "paymentMethod"]) || "-";
    const date = pick(b, ["billDate", "date", "paymentDate", "createdAt", "dueDate"]) || "";
    const statusVal = b.status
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
      status: statusVal,
      billDate: date,
      dueDate: date,
    };
  };

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await billApi.getAll();
      const list = Array.isArray(res.data) ? res.data : [];
      setBills(list.map(fixBill));
      setConnected(true);
      setStatus(`Connected · ${list.length} bills found`);
    } catch (err) {
      setConnected(false);
      setStatus("Backend connect aagala");
      setBills([]);
      setErrorMsg(err?.response?.data?.message || err?.message || "Backend-la irundhu bills load panna mudiyala.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e) => {
    e.preventDefault();
    const total = Number(form.amount);
    const paid = Number(form.paidAmount || 0);

    if (!form.customerName.trim()) return alert("Student Name enter pannunga!");
    if (!form.mobile.trim()) return alert("Mobile enter pannunga!");
    if (Number.isNaN(total) || total < 0) return alert("Valid Total Fee enter pannunga!");
    if (paid < 0) return alert("Paid amount negative-aa irukka koodadhu!");
    if (paid > total) return alert(`Paid ₹${paid} Total ₹${total} vida adhigam!`);

    const balance = total - paid;

    // CLEAN payload - Backend ku thevaiyana field mattum
    const payload = {
      customerName: form.customerName.trim(),
      mobile: form.mobile.trim(),
      district: form.district.trim(),
      course: form.course,
      duration: form.duration,
      amount: total,
      totalAmount: total,
      paidAmount: paid,
      balanceAmount: balance,
      paymentMode: form.paymentMode,
      transactionId: form.transactionId.trim(),
      billDate: form.paymentDate,
      paymentDate: form.paymentDate,
      dueDate: form.paymentDate,
      status: balance <= 0 ? "PAID" : "PENDING",
    };

    setSubmitting(true);
    setNotice("");
    try {
      await billApi.create(payload);
      const savedName = payload.customerName;
      setForm((prev) => ({
        ...prev,
        customerName: "",
        mobile: "",
        district: "",
        paidAmount: "",
        transactionId: "",
      }));
      setSearch("");
      await load();
      setNotice(
        `Bill Created: ${savedName} · Total ₹${total.toLocaleString("en-IN")} · Paid ₹${paid.toLocaleString("en-IN")} · Pending ₹${balance.toLocaleString("en-IN")}`
      );
    } catch (err) {
      alert("Failed: " + (err?.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  // FIX: Backend la PAID-a save pannanum - localStorage illa
  const markPaid = async (bill) => {
    const remaining = Number(bill.balanceAmount);
    if (remaining <= 0) return;

    const label = bill.customerName || `ID ${bill.id}`;
    if (
      !window.confirm(
        `Full Balance Pay Pannalama?\n\n${label}\nTotal: ₹${bill.amount} | Paid: ₹${bill.paidAmount}\nPending: ₹${remaining}`
      )
    ) {
      return;
    }

    setBusyId(bill.id);
    setNotice("");
    try {
      const payload = {
        paidAmount: Number(bill.amount),
        balanceAmount: 0,
        status: "PAID",
        paymentMode: bill.paymentMode,
      };
      try {
        await billApi.pay(bill.id, payload);
      } catch {
        await billApi.update(bill.id, { ...bill, ...payload });
      }
      await load();
      setNotice(`Full Payment Done: ${label} · ₹${remaining.toLocaleString("en-IN")} marked PAID`);
    } catch (err) {
      alert("Backend la save aagala! Backend Controller-a paakanum. Error: " + (err?.response?.data?.message || err.message));
    } finally {
      setBusyId(null);
    }
  };

  const del = async (id) => {
    if (!window.confirm("Delete this bill?")) return;
    setBusyId(id);
    try {
      await billApi.delete(id);
      await load();
    } catch (e) {
      alert(e?.response?.data?.message || e.message);
    } finally {
      setBusyId(null);
    }
  };

  const searchText = search.trim().toLowerCase();
  const filtered = bills.filter((b) => {
    if (!searchText) return true;
    return (
      String(b.customerName || "").toLowerCase().includes(searchText) ||
      String(b.mobile || "").includes(searchText) ||
      String(b.id ?? "").includes(searchText)
    );
  });

  const totalCollected = filtered.reduce((s, b) => s + Number(b.paidAmount || 0), 0);
  const totalPending = filtered.reduce((s, b) => s + Number(b.balanceAmount || 0), 0);
  const paidCount = filtered.filter((b) => b.status === "PAID").length;

  const previewTotal = Number(form.amount || 0);
  const previewPaid = Number(form.paidAmount || 0);
  const previewBalance = Math.max(0, previewTotal - previewPaid);

  const fmtINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Payments / Bills</h2>
          <p style={styles.subtitle}>Create bills, record partial/full payments, and track receipts</p>
        </div>
        <div style={styles.statusGroup}>
          <span
            style={{
              ...styles.statusPill,
              background: connected ? "#dcfce7" : "#fee2e2",
              color: connected ? "#166534" : "#991b1b",
            }}
          >
            {connected ? "●" : "○"} {status}
          </span>
          <span style={styles.countChip}>
            Total: {bills.length} · Showing: {filtered.length}
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={styles.kpiGrid}>
        <div style={{ ...styles.kpiCard, background: "#f0fdf4", borderColor: "#bbf7d0" }}>
          <div style={{ ...styles.kpiLabel, color: "#15803d" }}>Collected</div>
          <div style={{ ...styles.kpiValue, color: "#14532d" }}>{fmtINR(totalCollected)}</div>
        </div>
        <div style={{ ...styles.kpiCard, background: "#fef2f2", borderColor: "#fecaca" }}>
          <div style={{ ...styles.kpiLabel, color: "#b91c1c" }}>Pending</div>
          <div style={{ ...styles.kpiValue, color: "#7f1d1d" }}>{fmtINR(totalPending)}</div>
        </div>
        <div style={{ ...styles.kpiCard, background: "#eff6ff", borderColor: "#bfdbfe" }}>
          <div style={{ ...styles.kpiLabel, color: "#1d4ed8" }}>Paid Bills</div>
          <div style={{ ...styles.kpiValue, color: "#0a2a6b" }}>
            {paidCount} <span style={styles.kpiSub}>/ {filtered.length}</span>
          </div>
        </div>
      </div>

      {notice && (
        <div style={styles.noticeBanner}>
          <span>✅ {notice}</span>
          <button type="button" onClick={() => setNotice("")} style={styles.bannerClose}>✕</button>
        </div>
      )}

      {errorMsg && (
        <div style={styles.errorBanner}>
          <span>⚠️ {errorMsg}</span>
          <button type="button" onClick={load} style={styles.retryBtn}>Retry</button>
        </div>
      )}

      {/* Create Bill Form */}
      <form onSubmit={create} style={styles.formCard}>
        <h3 style={styles.sectionTitle}>Create New Bill</h3>

        <div style={styles.formGrid}>
          <div style={styles.field}>
            <label style={styles.label}>Student Name *</label>
            <input
              placeholder="e.g. Karthik R"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Mobile *</label>
            <input
              placeholder="10-digit mobile"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>District / State</label>
            <input
              placeholder="e.g. Chennai"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Course</label>
            <select
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value })}
              style={styles.input}
            >
              <option>Forex Trading - Gold</option>
              <option>Crypto Trading</option>
              <option>Gold</option>
              <option>Third Eye Rules</option>
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Total Fee (₹) *</label>
            <input
              type="number"
              min="0"
              placeholder="Total Fee"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Paid Amount (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={form.paidAmount}
              onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Payment Mode</label>
            <select
              value={form.paymentMode}
              onChange={(e) => setForm({ ...form, paymentMode: e.target.value })}
              style={styles.input}
            >
              <option>UPI - Phone pe</option>
              <option>UPI - GPay</option>
              <option>Cash</option>
              <option>Bank Transfer</option>
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Transaction ID / UTR</label>
            <input
              placeholder="Optional UTR ref"
              value={form.transactionId}
              onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Payment Date *</label>
            <input
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
              required
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.previewBar}>
          <span>
            Total: <strong>{fmtINR(previewTotal)}</strong> · Paid: <strong>{fmtINR(previewPaid)}</strong> · Mode:{" "}
            <strong>{form.paymentMode}</strong>
          </span>
          <span style={{ color: previewBalance > 0 ? "#dc2626" : "#15803d", fontWeight: 700 }}>
            Pending: {fmtINR(previewBalance)}
          </span>
        </div>

        <div style={styles.formActions}>
          <button type="submit" disabled={submitting} style={styles.primaryBtn}>
            {submitting ? "Creating..." : "+ Create Bill"}
          </button>
        </div>
      </form>

      {/* Toolbar */}
      <div style={styles.toolbar}>
        <input
          placeholder="🔍 Search by Name / Mobile / ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.searchInput}
        />
        {search && (
          <button type="button" onClick={() => setSearch("")} style={styles.clearBtn}>
            ✕ Clear
          </button>
        )}
        <button type="button" onClick={load} disabled={loading} style={styles.refreshBtn}>
          {loading ? "Loading..." : "🔄 Refresh"}
        </button>
      </div>

      {/* Table */}
      <div style={styles.tableCard}>
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Mobile</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Total</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Paid</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Pending</th>
                <th style={styles.th}>Mode</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Date</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" style={styles.emptyCell}>
                    Loading bills from backend...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="10" style={styles.emptyCell}>
                    No bills found — Pudhu bill create pannunga.
                  </td>
                </tr>
              ) : (
                filtered.map((b, idx) => {
                  const isPaid = b.status === "PAID";
                  const isBusy = busyId === b.id;
                  return (
                    <tr key={b.id ?? `bill-${idx}`} style={styles.tr}>
                      <td style={styles.td}>{b.id ?? "-"}</td>
                      <td style={{ ...styles.td, fontWeight: 600, color: b.customerName ? "#0f172a" : "#dc2626" }}>
                        {b.customerName || "(No Name - Backend la save aagala)"}
                      </td>
                      <td style={styles.td}>{b.mobile || "-"}</td>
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
                      <td style={styles.td}>{b.paymentMode}</td>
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
                      <td style={{ ...styles.td, whiteSpace: "nowrap" }}>{b.billDate || b.dueDate || "-"}</td>
                      <td style={{ ...styles.td, textAlign: "right", whiteSpace: "nowrap" }}>
                        {b.balanceAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => markPaid(b)}
                            disabled={isBusy}
                            style={styles.payBtn}
                          >
                            {isBusy ? "..." : `Pay Full ${fmtINR(b.balanceAmount)}`}
                          </button>
                        )}{" "}
                        <button
                          type="button"
                          onClick={() => del(b.id)}
                          disabled={isBusy}
                          style={styles.delBtn}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    display: "flex",
    flexDirection: "column",
    gap: 14,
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
  statusGroup: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
  statusPill: {
    padding: "6px 12px",
    borderRadius: 999,
    fontWeight: 700,
    fontSize: 12.5,
  },
  countChip: {
    background: "#0a2a6b",
    color: "#fff",
    padding: "6px 12px",
    borderRadius: 999,
    fontWeight: 600,
    fontSize: 12.5,
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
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
    letterSpacing: "0.04em",
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: 800,
    marginTop: 6,
    fontVariantNumeric: "tabular-nums",
  },
  kpiSub: { fontSize: 14, fontWeight: 600, color: "#475569" },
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
  bannerClose: {
    background: "transparent",
    border: "none",
    color: "inherit",
    cursor: "pointer",
    fontWeight: 700,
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
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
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
  previewBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    padding: "10px 14px",
    borderRadius: 8,
    marginTop: 14,
    fontSize: 13.5,
  },
  formActions: { display: "flex", justifyContent: "flex-end", marginTop: 12 },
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
  toolbar: { display: "flex", gap: 8, flexWrap: "wrap" },
  searchInput: {
    flex: "1 1 260px",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    background: "#fff",
  },
  clearBtn: {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    padding: "10px 14px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
  },
  refreshBtn: {
    background: "#fff",
    color: "#0a2a6b",
    border: "1px solid #cbd5e1",
    padding: "10px 14px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
  },
  tableCard: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    overflow: "hidden",
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
  },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 860 },
  th: {
    padding: "12px 10px",
    textAlign: "left",
    fontSize: 12,
    fontWeight: 700,
    background: "#0a2a6b",
    color: "#fff",
    whiteSpace: "nowrap",
  },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "11px 10px", fontSize: 13.5, verticalAlign: "middle" },
  num: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
  badge: {
    display: "inline-block",
    padding: "3px 9px",
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 700,
  },
  payBtn: {
    background: "#16a34a",
    color: "#fff",
    border: "none",
    padding: "6px 10px",
    borderRadius: 6,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 12,
  },
  delBtn: {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    padding: "6px 10px",
    borderRadius: 6,
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 600,
  },
  emptyCell: { textAlign: "center", padding: 28, color: "#64748b", fontSize: 14 },
};

export default Payments;