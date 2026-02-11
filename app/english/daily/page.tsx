"use client";

import { useEffect, useMemo, useState } from "react";
import ThemeToggle from "@/app/components/ThemeToggle";

type EssayPYQ = {
  year: string;
  topic: string;
  outline: string[];
  fullScoreAnswer: string;
  whyThisScores: string[];
};

type PrecisPYQ = {
  year: string;
  title: string;
  passage: string;
  precis: string;
  keyPointsCovered: string[];
  whyThisScores: string[];
};

type RCPYQ = {
  year: string;
  title: string;
  passage: string;
  qa: { q: string; options: string[]; answerIndex: number; explanation: string }[];
  strategy: string[];
};

type EnglishPYQ = {
  essays: EssayPYQ[];
  precis: PrecisPYQ[];
  rc: RCPYQ[];
};

export default function EnglishPYQPage() {
  const [data, setData] = useState<EnglishPYQ | null>(null);
  const [tab, setTab] = useState<"essay" | "precis" | "rc">("essay");
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/data/english_pyq.json").then(r => r.json()).then(setData).catch(() => setData(null));
  }, []);

  const list = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();

    const arr =
      tab === "essay" ? data.essays :
      tab === "precis" ? data.precis :
      data.rc;

    if (!needle) return arr as any[];
    return (arr as any[]).filter((x) => JSON.stringify(x).toLowerCase().includes(needle));
  }, [data, tab, q]);

  return (
    <main style={page}>
      <div style={topBar}>
        <div>
          <h1 style={{ margin: 0 }}>English PYQ Bank (Full-score answers)</h1>
          <div style={{ color: "var(--muted)", marginTop: 4 }}>
            Structured answers + “why this scores full marks”
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <ThemeToggle />
          <a href="/english" style={btnPrimaryLink}>Practice</a>
          <a href="/english/daily" style={btnGhostLink}>Daily Reading</a>
          <a href="/" style={btnGhostLink}>Home</a>
        </div>
      </div>

      <section style={{ ...card, marginTop: 14 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button onClick={() => setTab("essay")} style={tab === "essay" ? btnPrimary : btnGhost}>Essay</button>
          <button onClick={() => setTab("precis")} style={tab === "precis" ? btnPrimary : btnGhost}>Precis</button>
          <button onClick={() => setTab("rc")} style={tab === "rc" ? btnPrimary : btnGhost}>RC</button>

          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search PYQs…" style={input} />

          <div style={{ marginLeft: "auto", color: "var(--muted)" }}>
            Items: <b style={{ color: "var(--text)" }}>{list.length}</b>
          </div>
        </div>
      </section>

      <div style={{ marginTop: 12, display: "grid", gap: 12 }}>
        {!data ? (
          <div style={card}>Loading… (Add content in public/data/english_pyq.json)</div>
        ) : (
          list.map((x: any, idx: number) => (
            <section key={idx} style={card}>
              {tab === "essay" && (
                <>
                  <div style={{ fontWeight: 900 }}>({x.year}) Essay: {x.topic}</div>
                  <div style={{ marginTop: 10, fontWeight: 900 }}>Outline</div>
                  <ul style={{ marginTop: 6 }}>
                    {x.outline.map((p: string, i: number) => <li key={i}>{p}</li>)}
                  </ul>

                  <div style={{ marginTop: 10, fontWeight: 900 }}>Full-score Answer</div>
                  <pre style={content}>{x.fullScoreAnswer}</pre>

                  <div style={{ marginTop: 10, fontWeight: 900 }}>Why this scores full marks</div>
                  <ul style={{ marginTop: 6, color: "var(--muted)" }}>
                    {x.whyThisScores.map((p: string, i: number) => <li key={i}>{p}</li>)}
                  </ul>
                </>
              )}

              {tab === "precis" && (
                <>
                  <div style={{ fontWeight: 900 }}>({x.year}) Precis: {x.title}</div>
                  <div style={{ marginTop: 10, fontWeight: 900 }}>Passage</div>
                  <pre style={content}>{x.passage}</pre>

                  <div style={{ marginTop: 10, fontWeight: 900 }}>Ideal Precis</div>
                  <pre style={content}>{x.precis}</pre>

                  <div style={{ marginTop: 10, fontWeight: 900 }}>Key points covered</div>
                  <ul style={{ marginTop: 6, color: "var(--muted)" }}>
                    {x.keyPointsCovered.map((p: string, i: number) => <li key={i}>{p}</li>)}
                  </ul>

                  <div style={{ marginTop: 10, fontWeight: 900 }}>Why this scores</div>
                  <ul style={{ marginTop: 6, color: "var(--muted)" }}>
                    {x.whyThisScores.map((p: string, i: number) => <li key={i}>{p}</li>)}
                  </ul>
                </>
              )}

              {tab === "rc" && (
                <>
                  <div style={{ fontWeight: 900 }}>({x.year}) RC: {x.title}</div>
                  <pre style={content}>{x.passage}</pre>

                  <div style={{ marginTop: 10, fontWeight: 900 }}>Questions + Answers</div>
                  <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
                    {x.qa.map((q: any, i: number) => (
                      <div key={i} style={qaCard}>
                        <div style={{ fontWeight: 900 }}>Q{i + 1}. {q.q}</div>
                        <div style={{ marginTop: 6, color: "var(--muted)", fontSize: 13 }}>
                          {q.options.map((o: string, j: number) => (
                            <div key={j}>
                              {String.fromCharCode(65 + j)}. {o}{j === q.answerIndex ? "  ✅" : ""}
                            </div>
                          ))}
                        </div>
                        <div style={{ marginTop: 8, color: "var(--muted)" }}>
                          <b style={{ color: "var(--text)" }}>Explanation:</b> {q.explanation}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginTop: 10, fontWeight: 900 }}>Strategy</div>
                  <ul style={{ marginTop: 6, color: "var(--muted)" }}>
                    {x.strategy.map((p: string, i: number) => <li key={i}>{p}</li>)}
                  </ul>
                </>
              )}
            </section>
          ))
        )}
      </div>
    </main>
  );
}

const page: React.CSSProperties = {
  padding: 24,
  background: "var(--bg)",
  minHeight: "100vh",
  color: "var(--text)",
  fontFamily: "system-ui",
};

const topBar: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  flexWrap: "wrap",
};

const card: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 14,
  background: "var(--surface)",
  padding: 14,
};

const qaCard: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 12,
  background: "var(--codeBg)",
  padding: 12,
};

const content: React.CSSProperties = {
  marginTop: 8,
  whiteSpace: "pre-wrap",
  lineHeight: 1.65,
  background: "var(--codeBg)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  padding: 12,
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  fontSize: 13.5,
};

const btnGhost: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "transparent",
  color: "var(--text)",
  fontWeight: 900,
  cursor: "pointer",
};

const btnPrimary: React.CSSProperties = {
  ...btnGhost,
  border: "1px solid var(--btn)",
  background: "var(--btn)",
  color: "var(--btnText)",
};

const btnPrimaryLink: React.CSSProperties = {
  ...btnPrimary,
  textDecoration: "none",
  display: "inline-block",
};

const btnGhostLink: React.CSSProperties = {
  ...btnGhost,
  textDecoration: "none",
  display: "inline-block",
};

const input: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  color: "var(--text)",
  fontWeight: 700,
  minWidth: 260,
};
