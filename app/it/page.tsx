// app/it/page.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ThemeToggle from "@/app/components/ThemeToggle";
import type { AttemptState, ScoreBreakdown } from "@/lib/scoring";
import { scorePaper, topicWise } from "@/lib/scoring";
import type { GeneratedPaper, MCQ, MockConfig } from "@/lib/types";
import { generatePaper } from "@/lib/generator";

const STORAGE_KEY = "sebi_it_active_attempt_v1";
const RESULT_KEY = "sebi_it_last_result_v1";

const config: MockConfig = {
  total: 100,
  distribution: {
    Algorithms: 30,
    "Data Structures": 40,
    "String Manipulation": 10,
    OOP: 20,
  },
  marking: { correct: 1, wrong: -0.25, unattempted: 0 },
  durationMinutes: 180,
};

type ActiveState = {
  paper: GeneratedPaper;
  attempt: AttemptState;
  currentIndex: number;
  endAt: number;
};

function initAttempt(paper: GeneratedPaper): AttemptState {
  const answers: Record<string, number | null> = {};
  const review: Record<string, boolean> = {};
  for (const q of paper.questions) {
    answers[q.id] = null;
    review[q.id] = false;
  }
  return { answers, review };
}

function formatTime(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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
  return <div style={questionText}>{text}</div>;
}

export default function ItPage() {
  const [bank, setBank] = useState<MCQ[] | null>(null);
  const [active, setActive] = useState<ActiveState | null>(null);
  const [now, setNow] = useState(Date.now());
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    fetch("/data/it_bank.json")
      .then((r) => r.json())
      .then(setBank)
      .catch(() => setBank([]));
  }, []);

  useEffect(() => {
    if (!bank) return;

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: ActiveState = JSON.parse(saved);
        setActive(parsed);
        return;
      } catch {}
    }

    const paper = generatePaper(bank, config);
    const attempt = initAttempt(paper);
    const endAt = Date.now() + config.durationMinutes * 60_000;

    const state: ActiveState = { paper, attempt, currentIndex: 0, endAt };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setActive(state);
  }, [bank]);

  useEffect(() => {
    tickRef.current = window.setInterval(() => setNow(Date.now()), 500);
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
  }, []);

  const remainingMs = active ? active.endAt - now : 0;

  useEffect(() => {
    if (!active) return;
    if (remainingMs <= 0) submit(active);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingMs, active?.paper.paperId]);

  const q = useMemo(() => {
    if (!active) return null;
    return active.paper.questions[active.currentIndex] ?? null;
  }, [active]);

  const breakdown: ScoreBreakdown | null = useMemo(() => {
    if (!active) return null;
    return scorePaper(active.paper, active.attempt);
  }, [active]);

  function persist(next: ActiveState) {
    setActive(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function setAnswer(questionId: string, optionIndex: number) {
    if (!active) return;
    persist({
      ...active,
      attempt: { ...active.attempt, answers: { ...active.attempt.answers, [questionId]: optionIndex } },
    });
  }

  function clearAnswer(questionId: string) {
    if (!active) return;
    persist({
      ...active,
      attempt: { ...active.attempt, answers: { ...active.attempt.answers, [questionId]: null } },
    });
  }

  function toggleReview(questionId: string) {
    if (!active) return;
    const cur = !!active.attempt.review[questionId];
    persist({
      ...active,
      attempt: { ...active.attempt, review: { ...active.attempt.review, [questionId]: !cur } },
    });
  }

  function goto(index: number) {
    if (!active) return;
    persist({ ...active, currentIndex: index });
  }

  function nextQ() {
    if (!active) return;
    goto(Math.min(active.currentIndex + 1, active.paper.questions.length - 1));
  }

  function prevQ() {
    if (!active) return;
    goto(Math.max(active.currentIndex - 1, 0));
  }

  function resetPaper() {
    if (!bank) return;
    const paper = generatePaper(bank, config);
    const attempt = initAttempt(paper);
    const endAt = Date.now() + config.durationMinutes * 60_000;
    const state: ActiveState = { paper, attempt, currentIndex: 0, endAt };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setActive(state);
  }

  function submit(state: ActiveState) {
    const final = scorePaper(state.paper, state.attempt);
    const tw = topicWise(state.paper, state.attempt);

    const result = {
      paperId: state.paper.paperId,
      createdAtISO: state.paper.createdAtISO,
      submittedAtISO: new Date().toISOString(),
      config: state.paper.config,
      breakdown: final,
      topicWise: tw,
      attempt: state.attempt,
      questions: state.paper.questions,
    };

    localStorage.setItem(RESULT_KEY, JSON.stringify(result));
    localStorage.removeItem(STORAGE_KEY);
    window.location.href = "/results";
  }

  if (!active || !q || !breakdown) {
    return (
      <main style={page}>
        <div>Loading IT mock…</div>
      </main>
    );
  }

  const selected = active.attempt.answers[q.id];
  const isReview = !!active.attempt.review[q.id];

  const attemptedCount = Object.values(active.attempt.answers).filter((v) => v !== null && v !== undefined).length;
  const reviewCount = Object.values(active.attempt.review).filter(Boolean).length;

  return (
    <main style={page}>
      <div style={topBar}>
        <div>
          <div style={{ fontWeight: 900 }}>SEBI IT Mock</div>
          <div style={{ fontSize: 12, opacity: 0.75, color: "var(--muted)" }}>
            Attempted: {attemptedCount}/{active.paper.questions.length} · Review: {reviewCount}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <ThemeToggle />
          <div style={{ padding: "6px 10px", border: "1px solid var(--border)", borderRadius: 10 }}>
            ⏱ {formatTime(remainingMs)}
          </div>
          <button onClick={() => submit(active)} style={btnDanger}>
            Submit
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 14, marginTop: 12 }}>
        <section style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <div style={{ fontWeight: 800 }}>
              Q{active.currentIndex + 1}.{" "}
              <span style={{ opacity: 0.75, fontWeight: 700, color: "var(--muted)" }}>
                [{q.topic}{q.subtopic ? ` · ${q.subtopic}` : ""}]
              </span>
            </div>
            <button onClick={() => toggleReview(q.id)} style={isReview ? btnReviewOn : btnReviewOff}>
              {isReview ? "★ Marked" : "☆ Mark for review"}
            </button>
          </div>

          <QuestionView text={q.question} />

          <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
            {q.options.map((opt, idx) => {
              const checked = selected === idx;

              return (
                <button
                  key={idx}
                  onClick={() => setAnswer(q.id, idx)}
                  style={{
                    ...optionBtn,
                    borderColor: checked ? "var(--btn)" : "var(--border)",
                    background: checked ? "var(--btn)" : "var(--surface)",
                    color: checked ? "var(--btnText)" : "var(--text)",
                  }}
                >
                  <span style={{ fontWeight: 900, marginRight: 10, lineHeight: 1.2 }}>
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span style={{ textAlign: "left", lineHeight: 1.4, whiteSpace: "pre-wrap" }}>{opt}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button onClick={prevQ} style={btnGhost}>
              Previous
            </button>
            <button onClick={() => clearAnswer(q.id)} style={btnGhost}>
              Clear
            </button>
            <button onClick={nextQ} style={btnPrimary}>
              Save & Next
            </button>
          </div>

          <div style={{ marginTop: 14, fontSize: 12, opacity: 0.75, color: "var(--muted)" }}>
            Scoring: +1 correct · −0.25 wrong · 0 unattempted · Duration: 180 mins
          </div>
        </section>

        <aside style={card}>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>Question Palette</div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 6 }}>
            {active.paper.questions.map((qq, idx) => {
              const ans = active.attempt.answers[qq.id];
              const rev = !!active.attempt.review[qq.id];

              let bg = "var(--surface)";
              let border = "var(--border)";
              let color = "var(--text)";

              if (idx === active.currentIndex) border = "var(--btn)";
              if (ans !== null && ans !== undefined) {
                bg = "var(--btn)";
                color = "var(--btnText)";
                border = "var(--btn)";
              }
              if (rev) {
                bg = "var(--codeBg)";
                border = "var(--btn)";
                color = "var(--text)";
              }
              if (rev && ans !== null && ans !== undefined) {
                bg = "var(--btn)";
                color = "var(--btnText)";
                border = "var(--btn)";
              }

              return (
                <button
                  key={qq.id}
                  onClick={() => goto(idx)}
                  title={rev ? "Marked for review" : ans !== null ? "Attempted" : "Not attempted"}
                  style={{
                    padding: "8px 0",
                    borderRadius: 10,
                    border: `1px solid ${border}`,
                    background: bg,
                    color,
                    fontWeight: 900,
                    lineHeight: 1,
                    textDecoration: rev ? "underline" : "none",
                    cursor: "pointer",
                  }}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
            {/* <div style={{ fontWeight: 900, marginBottom: 6 }}>Live Score (unofficial)</div>
            <div style={{ fontSize: 13, opacity: 0.9, color: "var(--muted)" }}>
              Correct: <b style={{ color: "var(--text)" }}>{breakdown.correct}</b> · Wrong:{" "}
              <b style={{ color: "var(--text)" }}>{breakdown.wrong}</b> · Unattempted:{" "}
              <b style={{ color: "var(--text)" }}>{breakdown.unattempted}</b>
            </div>
            <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900 }}>
              {breakdown.score.toFixed(2)} / {breakdown.maxScore}
            </div> */}

            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button onClick={resetPaper} style={btnGhost}>
                New Paper
              </button>
              <a href="/" style={{ ...btnLink, textDecoration: "none" }}>
                Home
              </a>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

const page: React.CSSProperties = {
  padding: 16,
  fontFamily: "system-ui",
  background: "var(--bg)",
  minHeight: "100vh",
  color: "var(--text)",
};

const topBar: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: 14,
  border: "1px solid var(--border)",
  borderRadius: 14,
  background: "var(--surface)",
  color: "var(--text)",
};

const card: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 14,
  padding: 14,
  background: "var(--surface)",
  color: "var(--text)",
  boxShadow: "0 1px 0 rgba(0,0,0,0.03)",
};

const questionText: React.CSSProperties = {
  marginTop: 10,
  fontSize: 16,
  lineHeight: 1.45,
  color: "var(--text)",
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

const optionBtn: React.CSSProperties = {
  width: "100%",
  border: "1px solid var(--border)",
  borderRadius: 14,
  padding: 12,
  cursor: "pointer",
  display: "flex",
  gap: 8,
  alignItems: "flex-start",
  lineHeight: 1.4,
  whiteSpace: "normal",
  textAlign: "left",
  background: "var(--surface)",
};

const btnPrimary: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--btn)",
  background: "var(--btn)",
  color: "var(--btnText)",
  fontWeight: 900,
  cursor: "pointer",
  flex: 1,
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

const btnDanger: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--danger)",
  background: "var(--danger)",
  color: "var(--dangerText)",
  fontWeight: 900,
  cursor: "pointer",
};


const btnReviewOn: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 12,
  border: "1px solid var(--btn)",
  background: "var(--btn)",
  color: "var(--btnText)",
  fontWeight: 900,
  cursor: "pointer",
  fontSize: 12,
};

const btnReviewOff: React.CSSProperties = {
  ...btnReviewOn,
  background: "transparent",
  color: "var(--text)",
  border: "1px solid var(--border)",
};

const btnLink: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "transparent",
  color: "var(--text)",
  fontWeight: 900,
  cursor: "pointer",
  display: "inline-block",
  textAlign: "center",
  flex: 1,
};

const codeBlockDummy = 0; // keep TS happy if you remove anything
