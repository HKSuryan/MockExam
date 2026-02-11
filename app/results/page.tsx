// app/results/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import ThemeToggle from "@/app/components/ThemeToggle";

const RESULT_KEY_V4 = "sebi_it_last_result_v4";
const RESULT_KEY_V3 = "sebi_it_last_result_v3";
const RESULT_KEY_V2 = "sebi_it_last_result_v2";
const RESULT_KEY_V1 = "sebi_it_last_result_v1";

type Filter = "ALL" | "WRONG" | "UNATTEMPTED" | "REVIEW";

function pct(n: number, d: number) {
  if (!d) return "0%";
  return `${Math.round((n / d) * 100)}%`;
}

function looksLikeCode(text: string) {
  return (
    text.includes("\n") ||
    /;|\{|\}|\bfor\s*\(|\bwhile\s*\(|\bif\s*\(|System\.out|console\.log|\bint\s+|\bString\s+|\bclass\s+|\breturn\s+/.test(
      text
    )
  );
}

function QuestionView({ text }: { text: string }) {
  if (looksLikeCode(text)) return <pre style={codeBlock}>{text}</pre>;
  return <div style={{ marginTop: 10, lineHeight: 1.5 }}>{text}</div>;
}

export default function ResultsPage() {
  const [result, setResult] = useState<any>(null);
  const [filter, setFilter] = useState<Filter>("WRONG");
  const [topic, setTopic] = useState<string>("ALL");
  const [qSearch, setQSearch] = useState("");

  useEffect(() => {
    const raw =
      localStorage.getItem(RESULT_KEY_V4) ||
      localStorage.getItem(RESULT_KEY_V3) ||
      localStorage.getItem(RESULT_KEY_V2) ||
      localStorage.getItem(RESULT_KEY_V1);

    if (!raw) return;
    try {
      setResult(JSON.parse(raw));
    } catch {}
  }, []);

  const topics = useMemo(() => {
    if (!result) return [];
    const keys = Object.keys(result.topicWise || {});
    return ["ALL", ...keys];
  }, [result]);

  const rows = useMemo(() => {
    if (!result) return [];
    const questions = result.questions || [];
    const attempt = result.attempt || { answers: {}, review: {} };

    return questions.map((q: any, idx: number) => {
      const your = attempt.answers[q.id];
      const isReview = !!attempt.review[q.id];
      const isUnattempted = your === null || your === undefined;
      const isCorrect = !isUnattempted && your === q.answerIndex;
      const isWrong = !isUnattempted && !isCorrect;

      return { idx, q, your, isReview, isUnattempted, isCorrect, isWrong };
    });
  }, [result]);

  const filtered = useMemo(() => {
    return rows
      .filter((r) => (topic === "ALL" ? true : r.q.topic === topic))
      .filter((r) => {
        if (filter === "ALL") return true;
        if (filter === "WRONG") return r.isWrong;
        if (filter === "UNATTEMPTED") return r.isUnattempted;
        if (filter === "REVIEW") return r.isReview;
        return true;
      })
      .filter((r) => {
        if (!qSearch.trim()) return true;
        const s = qSearch.toLowerCase();
        return (
          (r.q.question || "").toLowerCase().includes(s) ||
          (r.q.subtopic || "").toLowerCase().includes(s) ||
          (r.q.topic || "").toLowerCase().includes(s)
        );
      });
  }, [rows, filter, topic, qSearch]);

  if (!result) {
    return (
      <main style={page}>
        <h2>No saved result yet</h2>
        <p>Start an IT mock, submit it, then come back here.</p>
        <a href="/it" style={btn}>Start IT Mock</a>
      </main>
    );
  }

  const b = result.breakdown;
  const attemptedRecorded = Object.values(result.attempt?.answers || {}).filter((v: any) => v !== null && v !== undefined).length;

  return (
    <main style={page}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div>
          <h1 style={{ margin: 0 }}>IT Mock Result</h1>
          <div style={{ color: "var(--muted)", marginTop: 6 }}>
            Paper: <b style={{ color: "var(--text)" }}>{result.paperId}</b> · Submitted:{" "}
            <b style={{ color: "var(--text)" }}>{new Date(result.submittedAtISO).toLocaleString()}</b>
          </div>
          <div style={{ color: "var(--muted)", marginTop: 6 }}>
            Marking: +1 correct · −0.25 wrong · 0 unattempted · Duration:{" "}
            <b style={{ color: "var(--text)" }}>{result.config?.durationMinutes} min</b>
          </div>
          <div style={{ color: "var(--muted)", marginTop: 6 }}>
            Attempted recorded: <b style={{ color: "var(--text)" }}>{attemptedRecorded}</b> / {result.questions?.length || 0}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <ThemeToggle />
          <a href="/it" style={btn}>New IT Mock</a>
          <a href="/" style={btnGhost}>Home</a>
        </div>
      </div>

      <section style={{ ...card, marginTop: 14 }}>
        <div style={{ fontWeight: 900, fontSize: 30 }}>
          {Number(b.score).toFixed(2)} / {b.maxScore}
        </div>
        <div style={{ marginTop: 6, color: "var(--muted)" }}>
          Correct: <b style={{ color: "var(--text)" }}>{b.correct}</b> · Wrong:{" "}
          <b style={{ color: "var(--text)" }}>{b.wrong}</b> · Unattempted:{" "}
          <b style={{ color: "var(--text)" }}>{b.unattempted}</b>
        </div>
      </section>

      <h2 style={{ marginTop: 18, marginBottom: 8 }}>Topic-wise Breakdown</h2>
      <section style={card}>
        {Object.entries(result.topicWise || {}).map(([t, v]: any) => {
          const attempted = v.total - v.unattempted;
          const acc = attempted ? pct(v.correct, attempted) : "0%";
          return (
            <div key={t} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontWeight: 900 }}>{t}</div>
              <div style={{ color: "var(--muted)", fontSize: 13 }}>
                Total: <b style={{ color: "var(--text)" }}>{v.total}</b> · Attempted:{" "}
                <b style={{ color: "var(--text)" }}>{attempted}</b> · Correct:{" "}
                <b style={{ color: "var(--text)" }}>{v.correct}</b> · Wrong:{" "}
                <b style={{ color: "var(--text)" }}>{v.wrong}</b> · Unattempted:{" "}
                <b style={{ color: "var(--text)" }}>{v.unattempted}</b> · Accuracy:{" "}
                <b style={{ color: "var(--text)" }}>{acc}</b>
              </div>
            </div>
          );
        })}
      </section>

      <h2 style={{ marginTop: 18, marginBottom: 8 }}>Solution Review</h2>

      <section style={card}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <select value={filter} onChange={(e) => setFilter(e.target.value as any)} style={select}>
            <option value="WRONG">Wrong</option>
            <option value="UNATTEMPTED">Unattempted</option>
            <option value="REVIEW">Marked for review</option>
            <option value="ALL">All</option>
          </select>

          <select value={topic} onChange={(e) => setTopic(e.target.value)} style={select}>
            {topics.map((t: string) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <input
            value={qSearch}
            onChange={(e) => setQSearch(e.target.value)}
            placeholder="Search text / subtopic…"
            style={input}
          />

          <div style={{ marginLeft: "auto", color: "var(--muted)" }}>
            Showing <b style={{ color: "var(--text)" }}>{filtered.length}</b> / {rows.length}
          </div>
        </div>
      </section>

      <div style={{ marginTop: 12, display: "grid", gap: 12 }}>
        {filtered.map((r: any) => {
          const q = r.q;
          const your = r.your;

          const correctLetter = String.fromCharCode(65 + q.answerIndex);
          const yourLetter = your === null || your === undefined ? "—" : String.fromCharCode(65 + your);

          const status = r.isUnattempted ? "UNATTEMPTED" : r.isCorrect ? "CORRECT" : "WRONG";

          return (
            <section key={q.id} style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div style={{ fontWeight: 900 }}>
                  Q{r.idx + 1}.{" "}
                  <span style={{ color: "var(--muted)" }}>[{q.topic}{q.subtopic ? ` · ${q.subtopic}` : ""}]</span>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  {r.isReview && <span style={pillGray}>Marked</span>}
                  {status === "CORRECT" && <span style={pillGreen}>Correct</span>}
                  {status === "WRONG" && <span style={pillRed}>Wrong</span>}
                  {status === "UNATTEMPTED" && <span style={pillGray}>Unattempted</span>}
                </div>
              </div>

              <QuestionView text={q.question} />

              <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                {q.options.map((opt: string, idx: number) => {
                  const isCorrect = idx === q.answerIndex;
                  const isYours = your === idx;

                  let border = `1px solid var(--border)`;
                  let bg = "var(--surface)";

                  if (isCorrect) {
                    border = "1px solid #16a34a";
                    bg = "rgba(22,163,74,0.12)";
                  }
                  if (isYours && !isCorrect) {
                    border = "1px solid var(--danger)";
                    bg = "rgba(225,29,72,0.12)";
                  }

                  return (
                    <div key={idx} style={{ padding: 10, borderRadius: 12, border, background: bg }}>
                      <b>{String.fromCharCode(65 + idx)}.</b>{" "}
                      <span style={{ whiteSpace: "pre-wrap" }}>{opt}</span>
                      {isCorrect && (
                        <span style={{ marginLeft: 8, fontWeight: 900, color: "#16a34a" }}>✓ Correct</span>
                      )}
                      {isYours && !isCorrect && (
                        <span style={{ marginLeft: 8, fontWeight: 900, color: "var(--danger)" }}>✗ Your choice</span>
                      )}
                      {isYours && isCorrect && (
                        <span style={{ marginLeft: 8, fontWeight: 900, color: "#16a34a" }}>✓ Your choice</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: 12, fontSize: 13, color: "var(--muted)" }}>
                <div>
                  <b style={{ color: "var(--text)" }}>Your answer:</b> {yourLetter}{" "}
                  <span>({your === null || your === undefined ? "Not attempted" : q.options[your]})</span>
                </div>
                <div style={{ marginTop: 4 }}>
                  <b style={{ color: "var(--text)" }}>Correct answer:</b> {correctLetter}{" "}
                  <span>({q.options[q.answerIndex]})</span>
                </div>
              </div>

              <div style={{ marginTop: 10 }}>
                <div style={{ fontWeight: 900 }}>Explanation</div>
                <div style={{ marginTop: 6, lineHeight: 1.5, color: "var(--muted)" }}>
                  {q.explanation || "Add explanation in the question bank for stronger learning."}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}

const page: React.CSSProperties = {
  padding: 24,
  fontFamily: "system-ui",
  background: "var(--bg)",
  minHeight: "100vh",
  color: "var(--text)",
};

const card: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 14,
  padding: 14,
  background: "var(--surface)",
  color: "var(--text)",
};

const btn: React.CSSProperties = {
  display: "inline-block",
  padding: "10px 14px",
  borderRadius: 12,
  background: "var(--btn)",
  color: "var(--btnText)",
  textDecoration: "none",
  fontWeight: 900,
};

const btnGhost: React.CSSProperties = {
  ...btn,
  background: "transparent",
  color: "var(--text)",
  border: "1px solid var(--border)",
};

const select: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  color: "var(--text)",
  fontWeight: 800,
};

const input: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  color: "var(--text)",
  fontWeight: 700,
  minWidth: 240,
};

const codeBlock: React.CSSProperties = {
  marginTop: 10,
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
  lineHeight: 1.5,
  background: "var(--codeBg)",
  padding: 12,
  borderRadius: 12,
  border: "1px solid var(--border)",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  fontSize: 14,
  color: "var(--text)",
};

const pillBase: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 999,
  fontWeight: 900,
  fontSize: 12,
  border: "1px solid var(--border)",
};

const pillGreen: React.CSSProperties = {
  ...pillBase,
  background: "rgba(22,163,74,0.12)",
  border: "1px solid #16a34a",
  color: "#16a34a",
};

const pillRed: React.CSSProperties = {
  ...pillBase,
  background: "rgba(225,29,72,0.12)",
  border: "1px solid var(--danger)",
  color: "var(--danger)",
};

const pillGray: React.CSSProperties = {
  ...pillBase,
  background: "rgba(255,255,255,0.06)",
  color: "var(--text)",
};
