import React, { useEffect, useState, useCallback } from "react";
import { billApi } from "../services/api";

function Students() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    customerName: "",
    mobile: "",
    district: "",
    course: "Forex Trading - Gold",
    amount: 50000,
    paidAmount: "",
    paymentMode: "UPI - Phone pe",
    paymentDate: new Date().toLocaleDateString("en-CA"),
  });

  const pick = (b, keys) => {
    for (const k of keys) {
      if (b[k] !== undefined && b[k] !== null && b[k] !== "") return b[k];
    }
    return undefined;
  };

  // Backend mattum dhaan unmai - localStorage illa, Data pogadhu
  const fixBill = (b) => {
    const name =
      pick(b, ["customerName", "name", "studentName", "customer_name", "fullName"]) ||
      `Unknown (ID ${b.id ?? "?"})`;
    const mobile = pick(b, ["mobile", "phone", "phoneNumber", "contact", "customerEmail"]) || "";
    const district = pick(b, ["district", "state", "city", "place"]) || "-";
    const course = pick(b, ["course", "courseName"]) || "Forex Trading - Gold";

    const total = Number(
      pick(b, ["amount", "total", "totalAmount", "totalFees", "fees", "billAmount"]) || 0
    );
    const paid = Number(pick(b, ["paidAmount", "paid", "amountPaid", "collected"]) || 0);
    const balance = Math.max(0, total - paid);
    const mode = pick(b, ["paymentMode", "mode", "paymentMethod"]) || "-";
    const date = pick(b, ["billDate", "date", "paymentDate", "createdAt", "dueDate"]) || "";

    return {
      ...b,
      customerName: name,
      name,
      mobile,
      district,
      course,
      amount: total,
      paidAmount: paid,
      balanceAmount: balance,
      paymentMode: mode,
      status: balance <= 0 && total > 0 ? "PAID" : "PENDING",
      billDate: date,
    };
  };

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await billApi.getAll();
      const list = Array.isArray(res.data) ? res.data : [];
      setStudents(list.map(fixBill));
    } catch (e) {
      setStudents([]);
      setErrorMsg(e?.response?.data?.message || e?.message || "Students list load panna mudiyala.");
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
    const payload = {
      customerName: form.customerName.trim(),
      mobile: form.mobile.trim(),
      district: form.district.trim(),
      course: form.course,
      amount: total,
      totalAmount: total,
      paidAmount: paid,
      balanceAmount: balance,
      paymentMode: form.paymentMode,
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
      setForm((prev) => ({ ...prev, customerName: "", mobile: "", district: "", paidAmount: "" }));
      setSearch("");
      await load();
      setNotice(`Student Added: ${savedName} · Total ₹${total.toLocaleString("en-IN")} · Pending ₹${balance.toLocaleString("en-IN")}`);
    } catch (err) {
      alert("Failed: " + (err?.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const del = async (id) => {
    if (!window.confirm("Delete this student?")) return;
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

  const searchText = search.trim().toLowerCase();
  const filtered = students.filter((b) => {
    if (!searchText) return true;
    return (
      String(b.customerName || "").toLowerCase().includes(searchText) ||
      String(b.mobile || "").includes(searchText) ||
      String(b.district || "").toLowerCase().includes(searchText) ||
      String(b.course || "").toLowerCase().includes(searchText) ||
      String(b.id ?? "").includes(searchText)
    );
  });

  const totalFees = filtered.reduce((s, b) => s + Number(b.amount || 0), 0);
  const totalPaid = filtered.reduce((s, b) => s + Number(b.paidAmount || 0), 0);
  const totalPending = filtered.reduce((s, b) => s + Number(b.balanceAmount || 0), 0);
  const formBalance = Math.max(0, Number(form.amount || 0) - Number(form.paidAmount || 0));
  const hasUnknown = students.some((b) => String(b.customerName).startsWith("Unknown"));

  const fmtINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Students — TradeMass</h2>
          <p style={styles.subtitle}>Enroll students, record fee payments, and track balances</p>
        </div>
        <span style={styles.countBadge}>Total: {students.length}</span>
      </div>

      {/* KPI Strip */}
      <div style={styles.kpiRow}>
        <div style={styles.kpiCard}>
          <div style={styles.kpiLabel}>Showing Records</div>
          <div style={styles.kpiValue}>{filtered.length} <span style={styles.kpiSub}>/ {students.length}</span></div>
        </div>
        <div style={styles.kpiCard}>
          <div style={styles.kpiLabel}>Total Fees</div>
          <div style={{ ...styles.kpiValue, color: "#0a2a6b" }}>{fmtINR(totalFees)}</div>
        </div>
        <div style={{ ...styles.kpiCard, background: "#f0fdf4", borderColor: "#bbf7d0" }}>
          <div style={{ ...styles.kpiLabel, color: "#15803d" }}>Collected</div>
          <div style={{ ...styles.kpiValue, color: "#14532d" }}>{fmtINR(totalPaid)}</div>
        </div>
        <div style={{ ...styles.kpiCard, background: "#fef2f2", borderColor: "#fecaca" }}>
          <div style={{ ...styles.kpiLabel, color: "#b91c1c" }}>Pending</div>
          <div style={{ ...styles.kpiValue, color: "#7f1d1d" }}>{fmtINR(totalPending)}</div>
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

      {/* Add Student Form */}
      <form onSubmit={create} style={styles.formCard}>
        <div style={styles.formTop}>
          <h3 style={styles.sectionTitle}>Add New Student</h3>
          <span style={styles.previewText}>
            Balance Preview: <strong style={{ color: formBalance > 0 ? "#dc2626" : "#15803d" }}>{fmtINR(formBalance)}</strong>
          </span>
        </div>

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
            <label style={styles.label}>Mobile Number *</label>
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
              placeholder="e.g. Puducherry"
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
            <label style={styles.label}>Payment Date *</label>
            <input
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
              required
              style={styles.input}
            />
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
        </div>

        <div style={styles.formActions}>
          <button type="submit" disabled={submitting} style={styles.primaryBtn}>
            {submitting ? "Saving..." : "+ Add Student"}
          </button>
        </div>
      </form>

      {/* Search & Toolbar */}
      <div style={styles.toolbar}>
        <input
          placeholder="🔍 Search by Name / Mobile / District / Course / ID..."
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
                <th style={styles.th}>District</th>
                <th style={styles.th}>Course</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Total Fee</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Paid</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Balance</th>
                <th style={styles.th}>Mode</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Date</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="12" style={styles.emptyCell}>
                    Loading students from backend...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="12" style={styles.emptyCell}>
                    {students.length === 0 ? (
                      "No students found"
                    ) : (
                      <div>
                        <div style={{ fontWeight: 600, marginBottom: 10 }}>
                          Search &ldquo;{search}&rdquo; ku edhuvum illa. Total {students.length} students irukku.
                        </div>
                        <button type="button" onClick={() => setSearch("")} style={styles.primaryBtn}>
                          Show All {students.length} Students
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((b, idx) => {
                  const isUnknown = String(b.customerName).startsWith("Unknown");
                  const isPaid = b.status === "PAID";
                  return (
                    <tr key={b.id ?? `student-${idx}`} style={styles.tr}>
                      <td style={styles.td}>{b.id ?? "-"}</td>
                      <td style={{ ...styles.td, fontWeight: 600, color: isUnknown ? "#dc2626" : "#0f172a" }}>
                        {b.customerName}
                      </td>
                      <td style={styles.td}>{b.mobile || "-"}</td>
                      <td style={styles.td}>{b.district || "-"}</td>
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
                      <td style={{ ...styles.td, whiteSpace: "nowrap" }}>{b.billDate || "-"}</td>
                      <td style={{ ...styles.td, textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => del(b.id)}
                          disabled={deletingId === b.id}
                          style={styles.delBtn}
                        >
                          {deletingId === b.id ? "..." : "Delete"}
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

      {hasUnknown && (
        <div style={styles.warnBox}>
          <strong>Unknown bill detected:</strong> Backend-la Name save aagala. Delete panni pudhusa add pannunga.
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { display: "flex", flexDirection: "column", gap: 14, fontFamily: "system-ui, -apple-system, sans-serif" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 },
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
  kpiRow: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 },
  kpiCard: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: "14px 16px",
  },
  kpiLabel: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#64748b", letterSpacing: "0.04em" },
  kpiValue: { fontSize: 22, fontWeight: 800, marginTop: 6, fontVariantNumeric: "tabular-nums" },
  kpiSub: { fontSize: 13, fontWeight: 600, color: "#64748b" },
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
  bannerClose: { background: "transparent", border: "none", color: "inherit", cursor: "pointer", fontWeight: 700 },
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
  formTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: { margin: 0, color: "#0a2a6b", fontSize: 16, fontWeight: 700 },
  previewText: { fontSize: 13, color: "#475569", background: "#f8fafc", padding: "5px 10px", borderRadius: 6, border: "1px solid #e2e8f0" },
  formGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 },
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
  table: { width: "100%", borderCollapse: "collapse", minWidth: 920 },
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
  warnBox: {
    background: "#fef2f2",
    border: "1px solid #fecaca",
    padding: 12,
    borderRadius: 8,
    fontSize: 13,
    color: "#991b1b",
  },
};

export default Students;