import React from "react";

function Footer() {
  return (
    <footer style={styles.footer} className="no-print">
      <div style={styles.inner}>
        <div style={styles.primary}>
          © 2026 TradeMass Billing System. All rights reserved.
          <span style={styles.sep}>|</span>
          <span style={styles.tagline}>Learn · Practice · Grow</span>
        </div>
        <div style={styles.disclaimer}>
          Educational purpose only. TradeMass is not a SEBI-registered Investment Adviser or Research Analyst.
          Trading involves market risk.
        </div>
      </div>
    </footer>
  );
}

const styles = {
  footer: {
    background: "linear-gradient(135deg, #071d4a 0%, #0a2a6b 100%)",
    color: "#fff",
    borderTop: "3px solid #f59e0b",
    padding: "13px 20px",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  inner: {
    maxWidth: 1280,
    margin: "0 auto",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  primary: {
    fontSize: 12.5,
    fontWeight: 600,
    letterSpacing: "0.01em",
  },
  sep: {
    margin: "0 10px",
    color: "#f59e0b",
    fontWeight: 800,
  },
  tagline: {
    color: "#fde68a",
  },
  disclaimer: {
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.76)",
    lineHeight: 1.5,
  },
};

export default Footer;