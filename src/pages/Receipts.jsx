import React, { useEffect, useState, useCallback } from "react";
import { billApi } from "../services/api";

function Receipts() {
  const [bills, setBills] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const pick = (b, keys) => {
    for (const k of keys) {
      if (b[k] !== undefined && b[k] !== null && b[k] !== "") return b[k];
    }
    return undefined;
  };

  // localStorage vendaam - Backend mattum dhaan unmai
  const fixBill = (b) => {
    const name =
      pick(b, ["customerName", "name", "studentName", "customer_name", "fullName"]) ||
      `Unknown (ID ${b.id ?? "?"})`;
    const mobile = pick(b, ["mobile", "phone", "phoneNumber", "contact", "customerEmail"]) || "-";
    const district = pick(b, ["district", "state", "city"]) || "-";
    const course = pick(b, ["course", "courseName", "course_name"]) || "Forex Trading - Gold";
    const duration =
      pick(b, ["duration", "courseDuration"]) || "7 Days Live online class - 1 Month Practice";
    const total = Number(
      pick(b, ["amount", "total", "totalAmount", "totalFees", "fees", "billAmount"]) || 0
    );
    let paid = Number(pick(b, ["paidAmount", "paid", "amountPaid", "collected"]) || 0);

    // Backend PAID nu sonna, full amount paid
    if (b.status === "PAID" || String(b.status).toUpperCase() === "PAID") {
      paid = total;
    }

    const balance = Math.max(0, total - paid);
    const mode = pick(b, ["paymentMode", "mode", "paymentMethod"]) || "-";
    const txn = pick(b, ["transactionId", "transaction_id", "utr", "utrNo"]) || "-";
    const date =
      pick(b, ["billDate", "date", "paymentDate", "createdAt", "dueDate"]) ||
      new Date().toLocaleDateString("en-CA");

    return {
      ...b,
      customerName: name,
      name,
      mobile,
      district,
      course,
      duration,
      amount: total,
      paidAmount: paid,
      balanceAmount: balance,
      paymentMode: mode,
      transactionId: txn,
      status: balance <= 0 && total > 0 ? "PAID" : "PENDING",
      billDate: date,
    };
  };

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await billApi.getAll();
      const rawList = Array.isArray(res.data) ? res.data : [];
      const list = [...rawList.map(fixBill)].sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
      setBills(list);
      if (list.length > 0) {
        setSelectedId((prev) => (list.some((item) => item.id === prev) ? prev : list[list.length - 1].id));
      } else {
        setSelectedId(null);
      }
    } catch (err) {
      setBills([]);
      setErrorMsg(err?.response?.data?.message || err?.message || "Receipts load panna mudiyala.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selected =
    bills.find((b) => b.id === selectedId) || (bills.length > 0 ? bills[bills.length - 1] : null);

  const printReceipt = () => window.print();
  const fmtINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

  return (
    <div style={styles.page}>
      {/* Top Toolbar */}
      <div style={styles.header} className="no-print">
        <div>
          <h2 style={styles.title}>Receipts — TradeMass</h2>
          <p style={styles.subtitle}>Select a bill from the list column to preview and print a receipt</p>
        </div>
        <div style={styles.actions}>
          <button type="button" onClick={load} disabled={loading} style={styles.secondaryBtn}>
            {loading ? "Loading..." : "🔄 Refresh"}
          </button>
          <button
            type="button"
            onClick={printReceipt}
            disabled={!selected}
            style={{ ...styles.primaryBtn, opacity: selected ? 1 : 0.5 }}
          >
            🖨️ Print Receipt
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

      {/* Workspace: Left Scrollable Bill Column + Right Receipt Sheet */}
      <div style={styles.workspace}>
        <aside style={styles.listColumn} className="no-print">
          <div style={styles.columnHeader}>
            <span style={styles.columnTitle}>Bills List</span>
            <span style={styles.countBadge}>{bills.length}</span>
          </div>

          <div style={styles.scrollList}>
            {loading ? (
              <div style={styles.mutedText}>Loading receipts from backend...</div>
            ) : bills.length === 0 ? (
              <div style={styles.emptyBanner}>
                No bills found — Payments-la pudhu bill create pannunga.
              </div>
            ) : (
              bills.map((b, idx) => {
                const isActive = selected && b.id === selected.id;
                const isPaid = b.status === "PAID";
                return (
                  <button
                    key={b.id ?? `receipt-${idx}`}
                    type="button"
                    onClick={() => setSelectedId(b.id)}
                    style={{
                      ...styles.colItemBtn,
                      background: isActive ? "#0a2a6b" : "#f8fafc",
                      color: isActive ? "#fff" : "#0f172a",
                      borderColor: isActive ? "#0a2a6b" : "#e2e8f0",
                    }}
                  >
                    <div style={styles.colItemTop}>
                      <span style={styles.colId}>#{b.id ?? idx + 1}</span>
                      <span
                        style={{
                          ...styles.pillTag,
                          background: isPaid ? "#dcfce7" : "#fee2e2",
                          color: isPaid ? "#166534" : "#991b1b",
                        }}
                      >
                        {isPaid ? "PAID" : "PENDING"}
                      </span>
                    </div>
                    <div style={styles.colName}>{b.customerName}</div>
                    <div
                      style={{
                        ...styles.colMeta,
                        color: isActive ? "rgba(255,255,255,0.8)" : "#64748b",
                      }}
                    >
                      {fmtINR(b.amount)} · {b.billDate}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Receipt Sheet */}
        <div style={styles.sheetColumn}>
          {selected ? (
            <div style={styles.sheet} id="receipt">
              <div style={styles.banner}>
                <div style={styles.brandCol}>
                  <img src="/logo.png" alt="TradeMass Logo" style={styles.logo} />
                  <div>
                    <div style={styles.brandName}>TradeMass</div>
                    <div style={styles.tagline}>Learn · Practice · Grow</div>
                  </div>
                </div>

                <div style={styles.courseBanner}>
                  <div style={styles.bannerCourse}>{selected.course}</div>
                  <div style={styles.bannerSub}>Course</div>
                  <div style={styles.bannerMotto}>Trade Smart · Grow Wealth</div>
                  <div style={styles.bannerMarkets}>📈 Live Market · Forex · Gold · Crypto</div>
                </div>
              </div>

              <div style={styles.accentBar} />

              <div style={styles.sheetBody}>
                <div style={styles.receiptTitleRow}>
                  <span style={styles.receiptBadge}>Course Fees Receipt</span>
                  <span
                    style={{
                      ...styles.statusBadge,
                      background: selected.status === "PAID" ? "#dcfce7" : "#fee2e2",
                      color: selected.status === "PAID" ? "#166534" : "#991b1b",
                    }}
                  >
                    {selected.status === "PAID"
                      ? "✅ PAID IN FULL"
                      : `⏳ PENDING · ${fmtINR(selected.balanceAmount)}`}
                  </span>
                </div>

                <div style={styles.contentGrid}>
                  {/* Left: Details & Breakdown */}
                  <div style={styles.detailsCol}>
                    <table style={styles.metaTable}>
                      <tbody>
                        <tr>
                          <td style={styles.metaKey}>Receipt No</td>
                          <td style={styles.metaVal}>: &nbsp;TRD/2026/{selected.id ?? "-"}</td>
                        </tr>
                        <tr>
                          <td style={styles.metaKey}>Date</td>
                          <td style={styles.metaVal}>: &nbsp;{selected.billDate}</td>
                        </tr>
                        <tr>
                          <td style={styles.metaKey}>Student Name</td>
                          <td
                            style={{
                              ...styles.metaVal,
                              fontWeight: 700,
                              color: String(selected.customerName).startsWith("Unknown")
                                ? "#dc2626"
                                : "#0f172a",
                            }}
                          >
                            : &nbsp;{selected.customerName}
                          </td>
                        </tr>
                        <tr>
                          <td style={styles.metaKey}>Mobile</td>
                          <td style={styles.metaVal}>: &nbsp;{selected.mobile}</td>
                        </tr>
                        <tr>
                          <td style={styles.metaKey}>District</td>
                          <td style={styles.metaVal}>: &nbsp;{selected.district}</td>
                        </tr>
                        <tr>
                          <td style={styles.metaKey}>Course</td>
                          <td style={{ ...styles.metaVal, fontWeight: 700 }}>: &nbsp;{selected.course}</td>
                        </tr>
                        <tr>
                          <td style={styles.metaKey}>Course Duration</td>
                          <td style={styles.metaVal}>: &nbsp;{selected.duration}</td>
                        </tr>
                      </tbody>
                    </table>

                    <table style={styles.amountTable}>
                      <thead>
                        <tr style={styles.amountHead}>
                          <th style={styles.amountThLeft}>Particulars</th>
                          <th style={styles.amountThRight}>Amount (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={styles.amountRow}>
                          <td style={styles.amountLabel}>Total Course Fees</td>
                          <td style={styles.amountVal}>{fmtINR(selected.amount)}</td>
                        </tr>
                        <tr style={{ ...styles.amountRow, background: "#f0fdf4" }}>
                          <td style={styles.amountLabel}>Paid Amount</td>
                          <td style={{ ...styles.amountVal, color: "#15803d" }}>
                            {fmtINR(selected.paidAmount)}
                          </td>
                        </tr>
                        <tr
                          style={{
                            ...styles.amountRow,
                            background: selected.balanceAmount > 0 ? "#fef2f2" : "#f8fafc",
                          }}
                        >
                          <td style={styles.amountLabel}>Balance Amount</td>
                          <td
                            style={{
                              ...styles.amountVal,
                              color: selected.balanceAmount > 0 ? "#dc2626" : "#15803d",
                            }}
                          >
                            {fmtINR(selected.balanceAmount)}
                          </td>
                        </tr>
                        <tr style={styles.amountRow}>
                          <td style={styles.amountLabel}>Payment Mode</td>
                          <td style={styles.amountVal}>{selected.paymentMode}</td>
                        </tr>
                        <tr style={styles.amountRow}>
                          <td style={styles.amountLabel}>Transaction ID</td>
                          <td style={{ ...styles.amountVal, fontWeight: 500 }}>
                            {selected.transactionId}
                          </td>
                        </tr>
                        <tr style={styles.amountRow}>
                          <td style={styles.amountLabel}>Status</td>
                          <td
                            style={{
                              ...styles.amountVal,
                              color: selected.status === "PAID" ? "#15803d" : "#dc2626",
                            }}
                          >
                            {selected.status === "PAID"
                              ? "✅ PAID"
                              : `❌ PENDING - ${fmtINR(selected.balanceAmount)} Balance`}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Right: Thank You & Signature */}
                  <div style={styles.sideCol}>
                    <div style={styles.thankBox}>
                      <div style={styles.thankTitle}>Thank You!</div>
                      <div style={styles.thankDivider} />
                      <div style={styles.thankSub}>for choosing</div>
                      <div style={styles.thankBrand}>TradeMass</div>
                    </div>

                    <div style={styles.italicNote}>Keep Learning... Keep Trading...</div>

                    <div style={styles.sigBox}>
                      <img src="/signature.png" alt="Authorised Signature" style={styles.sigImg} />
                    </div>
                    <div style={styles.sigCaption}>Authorised Signature</div>
                  </div>
                </div>

                {/* IMPORTANT TERMS & REFUND POLICY */}
                <div style={styles.termsBox}>
                  <div style={styles.termsTitle}>IMPORTANT TERMS</div>
                  <p style={styles.termsPara}>
                    Educational purpose only. Trade Mass is not a SEBI-registered Investment Adviser or Research
                    Analyst. No profit or return is guaranteed. Trading involves market risk; students make their own
                    trading decisions. Refunds are governed by the terms disclosed and agreed before payment and
                    applicable law.
                  </p>
                  <div style={styles.termsTitle}>REFUND &amp; CANCELLATION POLICY</div>
                  <ol style={styles.termsList}>
                    <li>
                      Students can request a refund within the first 2 days from the course commencement date if they are
                      not satisfied with the course.
                    </li>
                    <li>Refund requests made after the initial 2-day period will not be accepted.</li>
                    <li>
                      Once the 2-day refund period is completed, the course fee becomes non-refundable, subject to
                      applicable laws.
                    </li>
                    <li>
                      Students are requested to carefully read and agree to these terms before joining the course.
                    </li>
                  </ol>
                </div>

                <div style={styles.footer}>
                  This is a computer generated receipt. · TradeMass · For queries contact Admin
                </div>
              </div>
            </div>
          ) : (
            <div style={styles.emptySheet}>Select or create a bill to preview its receipt.</div>
          )}
        </div>
      </div>

      {selected && String(selected.customerName).startsWith("Unknown") && (
        <div style={styles.warnBanner} className="no-print">
          ⚠️ Idhu pazhaya bill — Name illa. Delete panni Payments-la pudhusa create pannunga.
        </div>
      )}

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #receipt, #receipt * { visibility: visible; }
          #receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            max-width: 100%;
            border: none !important;
            box-shadow: none !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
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
  actions: { display: "flex", gap: 8, alignItems: "center" },
  primaryBtn: {
    background: "#0a2a6b",
    color: "#fff",
    border: "none",
    padding: "10px 18px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
  },
  secondaryBtn: {
    background: "#fff",
    color: "#0a2a6b",
    border: "1px solid #cbd5e1",
    padding: "10px 14px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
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
  workspace: {
    display: "grid",
    gridTemplateColumns: "minmax(250px, 300px) minmax(0, 1fr)",
    gap: 18,
    alignItems: "start",
  },
  listColumn: {
    background: "#fff",
    border: "1px solid #cbd5e1",
    borderRadius: 12,
    padding: 12,
    position: "sticky",
    top: 16,
  },
  columnHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "2px 4px 10px",
    borderBottom: "1px solid #e2e8f0",
    marginBottom: 10,
  },
  columnTitle: { fontWeight: 800, color: "#0a2a6b", fontSize: 14 },
  countBadge: {
    background: "#0a2a6b",
    color: "#fff",
    borderRadius: 999,
    padding: "2px 9px",
    fontSize: 12,
    fontWeight: 700,
  },
  scrollList: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    maxHeight: "72vh",
    overflowY: "auto",
    paddingRight: 4,
  },
  colItemBtn: {
    width: "100%",
    textAlign: "left",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #e2e8f0",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  colItemTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
  },
  colId: { fontWeight: 800, fontSize: 13 },
  colName: {
    fontWeight: 700,
    fontSize: 13.5,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  colMeta: { fontSize: 11.5, fontVariantNumeric: "tabular-nums" },
  pillTag: {
    padding: "2px 7px",
    borderRadius: 999,
    fontSize: 10,
    fontWeight: 800,
  },
  mutedText: { color: "#64748b", fontSize: 13.5, padding: 6 },
  emptyBanner: { color: "#64748b", fontSize: 13.5, padding: 8 },
  sheetColumn: { minWidth: 0 },
  emptySheet: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: 36,
    textAlign: "center",
    color: "#64748b",
  },
  sheet: {
    maxWidth: 820,
    width: "100%",
    margin: "0 auto",
    background: "#fff",
    border: "1px solid #cbd5e1",
    borderRadius: 12,
    overflow: "hidden",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.06)",
  },
  banner: { display: "flex", flexWrap: "wrap" },
  brandCol: {
    flex: "1 1 320px",
    padding: "16px 22px",
    display: "flex",
    alignItems: "center",
    gap: 14,
    background: "#fff",
  },
  logo: { width: 96, height: 96, objectFit: "cover", borderRadius: 12 },
  brandName: { fontSize: 20, fontWeight: 900, color: "#0a2a6b" },
  tagline: { fontSize: 12.5, fontWeight: 700, color: "#475569", marginTop: 4 },
  courseBanner: {
    flex: "1 1 320px",
    background: "linear-gradient(135deg, #0a2a6b 0%, #16449e 100%)",
    color: "#fff",
    padding: "20px 24px",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
  bannerCourse: { fontSize: 17, fontWeight: 700 },
  bannerSub: { fontSize: 20, fontWeight: 900, color: "#facc15", margin: "4px 0" },
  bannerMotto: { fontSize: 13, fontWeight: 700 },
  bannerMarkets: { fontSize: 11.5, marginTop: 6, opacity: 0.9 },
  accentBar: { height: 6, background: "#f59e0b", width: "100%" },
  sheetBody: { padding: "22px 26px" },
  receiptTitleRow: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  receiptBadge: {
    background: "#0a2a6b",
    color: "#fff",
    padding: "8px 26px",
    borderRadius: 999,
    fontWeight: 900,
    fontSize: 19,
  },
  statusBadge: { padding: "6px 14px", borderRadius: 999, fontWeight: 800, fontSize: 12 },
  contentGrid: { display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-start" },
  detailsCol: { flex: "1 1 420px" },
  metaTable: { width: "100%", fontSize: 14.5, borderCollapse: "collapse" },
  metaKey: { padding: "6px 8px 6px 0", fontWeight: 700, color: "#334155", width: 150 },
  metaVal: { padding: "6px 0", color: "#0f172a" },
  amountTable: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: 16,
    fontSize: 14.5,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    overflow: "hidden",
  },
  amountHead: { background: "#0a2a6b", color: "#fff" },
  amountThLeft: { padding: 10, textAlign: "left", fontSize: 13 },
  amountThRight: { padding: 10, textAlign: "right", fontSize: 13 },
  amountRow: { borderBottom: "1px solid #e2e8f0" },
  amountLabel: { padding: "10px 12px", fontWeight: 700, color: "#0f172a" },
  amountVal: {
    padding: "10px 12px",
    textAlign: "right",
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  sideCol: { flex: "1 1 210px", textAlign: "center" },
  thankBox: {
    background: "#eff6ff",
    border: "1px solid #dbeafe",
    padding: 20,
    borderRadius: 12,
  },
  thankTitle: { fontSize: 27, fontWeight: 900, color: "#0a2a6b" },
  thankDivider: {
    height: 3,
    background: "#f59e0b",
    margin: "10px auto",
    width: "70%",
    borderRadius: 999,
  },
  thankSub: { fontSize: 13, color: "#475569" },
  thankBrand: { fontWeight: 900, fontSize: 19, color: "#0f172a", marginTop: 2 },
  italicNote: { marginTop: 16, fontStyle: "italic", fontWeight: 700, color: "#0a2a6b", fontSize: 13 },
  sigBox: {
    marginTop: 22,
    height: 76,
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-end",
    overflow: "hidden",
  },
  sigImg: { width: 175, height: "auto", maxHeight: 70, objectFit: "contain" },
  sigCaption: {
    borderTop: "1px solid #334155",
    paddingTop: 6,
    fontSize: 12.5,
    fontWeight: 600,
    color: "#334155",
  },
  termsBox: {
    marginTop: 22,
    padding: "14px 16px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderTop: "3px solid #f59e0b",
    borderRadius: 8,
    textAlign: "left",
  },
  termsTitle: { color: "#0a2a6b", fontWeight: 900, fontSize: 12.5, marginBottom: 4 },
  termsPara: { fontSize: 11.5, lineHeight: 1.6, color: "#334155", margin: "0 0 12px 0" },
  termsList: { fontSize: 11.5, lineHeight: 1.6, color: "#334155", margin: 0, paddingLeft: 18 },
  footer: {
    marginTop: 18,
    fontSize: 12,
    color: "#64748b",
    textAlign: "center",
    borderTop: "1px solid #e2e8f0",
    paddingTop: 10,
  },
  warnBanner: {
    maxWidth: 820,
    width: "100%",
    margin: "0 auto",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 13,
    color: "#991b1b",
    textAlign: "center",
  },
};

export default Receipts;