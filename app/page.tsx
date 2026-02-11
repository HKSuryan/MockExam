export default function Home() {
  return (
    <main style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>SEBI Phase-2 Mock (Local)</h1>
      <p style={{ marginTop: 0, opacity: 0.8 }}>
        IT Paper (MCQ) + English Descriptive practice. Runs fully on localhost.
      </p>

      <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
        <a href="/it" style={btnStyle}>Start IT Mock</a>
        <a href="/english" style={btnStyle}>English Practice</a>
        <a href="/results" style={btnStyleGhost}>View Last IT Result</a>
        <a href="/english/pyq" style={btnStyle}>English PYQ</a>
        <a href="/english/daily" style={btnStyleGhost}>View English Daily</a>
        <a href="/syllabus" style={btnStyleGhost}>IT Detailed Topics</a>
      </div>

      <div style={{ marginTop: 24, opacity: 0.85 }}>
        <div><b>IT marking:</b> +1 correct, −0.25 wrong, 0 unattempted</div>
        <div><b>Tip:</b> This MVP uses a local question bank (reliable). Expand JSON daily.</div>
      </div>
    </main>
  );
}

const btnStyle: React.CSSProperties = {
  display: "inline-block",
  padding: "10px 14px",
  borderRadius: 10,
  background: "#111",
  color: "#fff",
  textDecoration: "none",
  fontWeight: 600,
};

const btnStyleGhost: React.CSSProperties = {
  ...btnStyle,
  background: "transparent",
  color: "#111",
  border: "1px solid #ddd",
};
