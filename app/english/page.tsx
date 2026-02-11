"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ThemeToggle from "@/app/components/ThemeToggle";
import { scoreEssayAuto } from "@/lib/essayScorer";

type EnglishBank = {
  essay: string[];
  precis: { title: string; passage: string }[];
  rc: {
    title: string;
    passage: string;
    questions: { q: string; options: string[]; answerIndex: number }[];
  }[];
};

function formatTime(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function sentenceCount(text: string) {
  const t = text.trim();
  if (!t) return 0;
  // crude but useful
  const parts = t.split(/[.!?]+/).map((x) => x.trim()).filter(Boolean);
  return parts.length;
}

function avgSentenceLen(text: string) {
  const wc = wordCount(text);
  const sc = sentenceCount(text);
  if (!sc) return 0;
  return Math.round((wc / sc) * 10) / 10;
}

function normalizeWords(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

const FILLERS = new Set([
  "very","really","basically","actually","literally","just","quite","somewhat",
  "maybe","perhaps","kind","sort","thing","things","stuff"
]);

const WEAK_STARTERS = new Set(["and","but","so","then","also"]);

function topRepeatedWords(text: string, minLen = 4) {
  const words = normalizeWords(text).filter((w) => w.length >= minLen);
  const freq: Record<string, number> = {};
  for (const w of words) freq[w] = (freq[w] || 0) + 1;

  const commonStop = new Set([
    "this","that","there","their","they","with","from","have","were","been","will","would",
    "what","when","where","which","while","because","could","should","into","over","under",
    "more","most","than","then","them","your","yours","about","these","those","such","some",
    "also","only","much","many","very","just","like","make","made","time","people"
  ]);

  return Object.entries(freq)
    .filter(([w, c]) => c >= 3 && !commonStop.has(w))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
}

function fillerCount(text: string) {
  const words = normalizeWords(text);
  let c = 0;
  for (const w of words) if (FILLERS.has(w)) c++;
  return c;
}

// very rough heuristic: "was/were/is/are + V3-ish" (not perfect)
function passiveHints(text: string) {
  const t = text.toLowerCase();
  const matches = t.match(/\b(is|are|was|were|been|be)\b\s+\b(\w+ed|\w+en)\b/g);
  return matches ? matches.slice(0, 6) : [];
}

function longSentenceHints(text: string) {
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const hints: { sentence: string; words: number }[] = [];
  for (const s of sentences) {
    const wc = wordCount(s);
    if (wc >= 28) hints.push({ sentence: s.slice(0, 120) + (s.length > 120 ? "…" : ""), words: wc });
  }
  return hints.slice(0, 5);
}

function extractKeywords(passage: string) {
  const words = normalizeWords(passage).filter((w) => w.length >= 5);
  const freq: Record<string, number> = {};
  for (const w of words) freq[w] = (freq[w] || 0) + 1;

  const stop = new Set([
    "which","their","there","these","those","about","would","should","could","while","where",
    "because","through","within","without","under","above","between","against","among","into",
    "since","after","before","being","those","other","often","helps","helped","helping"
  ]);

  return Object.entries(freq)
    .filter(([w]) => !stop.has(w))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([w]) => w);
}

type Rubric = {
  structure: boolean;
  relevance: boolean;
  clarity: boolean;
  grammar: boolean;
  concision: boolean;
};

function rubricScore(r: Rubric) {
  // 5 checks, each worth 4 => /20
  return Object.values(r).filter(Boolean).length * 4;
}

export default function EnglishPage() {
  const [bank, setBank] = useState<EnglishBank | null>(null);
  const [mode, setMode] = useState<"essay" | "precis" | "rc">("essay");
  const [prompt, setPrompt] = useState<any>(null);
  const [answer, setAnswer] = useState("");
  const [now, setNow] = useState(Date.now());
  const [endAt, setEndAt] = useState<number | null>(null);

  const [rubric, setRubric] = useState<Rubric>({
    structure: false,
    relevance: false,
    clarity: false,
    grammar: false,
    concision: false,
  });

  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    fetch("/data/english_bank.json").then(r => r.json()).then(setBank).catch(() => setBank(null));
  }, []);

  useEffect(() => {
    tickRef.current = window.setInterval(() => setNow(Date.now()), 500);
    return () => { if (tickRef.current) window.clearInterval(tickRef.current); };
  }, []);

  const remainingMs = endAt ? endAt - now : 0;
const auto = useMemo(() => scoreEssayAuto(answer, mode === "precis" ? "precis" : "essay"), [answer, mode]);

  const wc = useMemo(() => wordCount(answer), [answer]);
  const sc = useMemo(() => sentenceCount(answer), [answer]);
  const avgLen = useMemo(() => avgSentenceLen(answer), [answer]);
  const fillers = useMemo(() => fillerCount(answer), [answer]);
  const repeated = useMemo(() => topRepeatedWords(answer), [answer]);
  const passive = useMemo(() => passiveHints(answer), [answer]);
  const longSent = useMemo(() => longSentenceHints(answer), [answer]);

  const suggestions = useMemo(() => {
    const tips: string[] = [];
    if (mode === "precis") {
      if (wc > 170) tips.push("Precis is too long — try 120–150 words.");
      if (wc > 0 && wc < 90) tips.push("Precis looks too short — include key points, keep it complete.");
    } else if (mode === "essay") {
      if (wc > 0 && wc < 180) tips.push("Essay seems short — add 2–3 strong body points + conclusion.");
      if (wc > 450) tips.push("Essay may be too long for time — tighten repetition and examples.");
    }
    if (avgLen >= 22) tips.push("Your sentences are long — split some sentences (target 12–18 words avg).");
    if (fillers >= 6) tips.push("Too many filler words (very/actually/basically). Remove to sound formal.");
    if (repeated.length >= 4) tips.push("You repeat words frequently — use synonyms or restructure.");
    if (passive.length >= 3) tips.push("Many passive constructions — convert some to active voice.");
    return tips.slice(0, 6);
  }, [mode, wc, avgLen, fillers, repeated.length, passive.length]);

  const passageKeywords = useMemo(() => {
    if (!prompt?.passage) return [];
    return extractKeywords(prompt.passage);
  }, [prompt]);

  function start60Min() {
    setEndAt(Date.now() + 60 * 60_000);
  }
  function stopTimer() {
    setEndAt(null);
  }

  function pickNew() {
    if (!bank) return;
    setAnswer("");
    setRubric({ structure: false, relevance: false, clarity: false, grammar: false, concision: false });

    if (mode === "essay") {
      const t = bank.essay[Math.floor(Math.random() * bank.essay.length)];
      setPrompt({ type: "essay", topic: t });
    } else if (mode === "precis") {
      const p = bank.precis[Math.floor(Math.random() * bank.precis.length)];
      setPrompt({ type: "precis", ...p });
    } else {
      const r = bank.rc[Math.floor(Math.random() * bank.rc.length)];
      setPrompt({ type: "rc", ...r });
    }
  }

  function saveLocally() {
    const payload = {
      mode,
      prompt,
      answer,
      savedAtISO: new Date().toISOString(),
      metrics: { words: wc, sentences: sc, avgSentenceLen: avgLen, fillers, repeatedWords: repeated },
      rubric,
      rubricScore: rubricScore(rubric),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `english_${mode}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const rubScore = rubricScore(rubric);

  return (
    <main style={page}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0 }}>English Practice</h1>
          <div style={{ color: "var(--muted)", marginTop: 4 }}>
            Exam-friendly writing + self-checks + export. (No negative marking in English.)
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <ThemeToggle />
          <div style={{ padding: "6px 10px", border: "1px solid var(--border)", borderRadius: 10 }}>
            ⏱ {endAt ? formatTime(remainingMs) : "Not running"}
          </div>
          <button onClick={start60Min} style={btnPrimary}>Start 60 min</button>
          <button onClick={stopTimer} style={btnGhost}>Stop</button>
          <a href="/" style={{ ...btnGhost, textDecoration: "none" }}>Home</a>
        </div>
      </div>

      <section style={{ ...card, marginTop: 14 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <select value={mode} onChange={(e) => setMode(e.target.value as any)} style={select}>
            <option value="essay">Essay</option>
            <option value="precis">Precis</option>
            <option value="rc">Reading Comprehension</option>
          </select>
          <button onClick={pickNew} style={btnPrimary}>Generate set</button>
          <button onClick={saveLocally} style={btnGhost}>Export</button>

          <div style={{ marginLeft: "auto", color: "var(--muted)" }}>
            Words: <b style={{ color: "var(--text)" }}>{wc}</b> · Sentences: <b style={{ color: "var(--text)" }}>{sc}</b> · Avg/Sent:{" "}
            <b style={{ color: "var(--text)" }}>{avgLen}</b>
          </div>
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 14, marginTop: 14 }}>
        {/* Left: prompt + editor */}
        <section style={card}>
          {!prompt ? (
            <div style={{ color: "var(--muted)" }}>Click “Generate set”.</div>
          ) : (
            <>
              {prompt.type === "essay" && (
                <>
                  <div style={{ fontWeight: 900 }}>Essay Topic</div>
                  <div style={{ marginTop: 6 }}>{prompt.topic}</div>
                  <div style={{ marginTop: 10, color: "var(--muted)", fontSize: 13 }}>
                    Suggested structure: <b style={{ color: "var(--text)" }}>Intro (2–3 lines)</b> → <b style={{ color: "var(--text)" }}>2–3 body points</b> → <b style={{ color: "var(--text)" }}>Conclusion (2–3 lines)</b>
                  </div>
                </>
              )}

              {prompt.type === "precis" && (
                <>
                  <div style={{ fontWeight: 900 }}>Precis: {prompt.title}</div>
                  <div style={passage}>{prompt.passage}</div>
                  <div style={{ color: "var(--muted)", fontSize: 13 }}>
                    Target: <b style={{ color: "var(--text)" }}>120–150 words</b>. Neutral tone. No examples/opinions. Keep all key points.
                  </div>
                  <div style={{ marginTop: 10, color: "var(--muted)", fontSize: 13 }}>
                    Keywords you must cover:{" "}
                    <b style={{ color: "var(--text)" }}>{passageKeywords.join(", ") || "—"}</b>
                  </div>
                </>
              )}

              {prompt.type === "rc" && (
                <>
                  <div style={{ fontWeight: 900 }}>RC: {prompt.title}</div>
                  <div style={passage}>{prompt.passage}</div>
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontWeight: 900 }}>Quick questions (optional)</div>
                    {prompt.questions.map((x: any, i: number) => (
                      <div key={i} style={{ marginTop: 8, color: "var(--muted)" }}>
                        <div style={{ color: "var(--text)" }}>
                          <b>Q{i + 1}.</b> {x.q}
                        </div>
                        <div style={{ fontSize: 13 }}>
                          Options: {x.options.join(" | ")}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          <div style={{ marginTop: 14 }}>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={mode === "precis" ? "Write your precis here..." : "Write here..."}
              style={textarea}
            />
          </div>
        </section>

        {/* Right: feedback panel */}
        <aside style={card}>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>Feedback Panel</div>
<div style={{ marginTop: 12 }}>
  <div style={{ fontWeight: 900 }}>Auto Score (0–20)</div>
  <div style={{ marginTop: 6, fontSize: 22, fontWeight: 900 }}>
    {auto.score20}/20
  </div>
  <div style={{ marginTop: 6, color: "var(--muted)", fontSize: 13 }}>
    Structure: {auto.breakdown.structure}/5 · Clarity: {auto.breakdown.clarity}/4 · Concision: {auto.breakdown.concision}/4 · Grammar: {auto.breakdown.grammarProxy}/5 · Relevance: {auto.breakdown.relevanceProxy}/2
  </div>
  {auto.tips.length ? (
    <ul style={{ marginTop: 8, paddingLeft: 18, color: "var(--muted)", fontSize: 13 }}>
      {auto.tips.map((t, i) => <li key={i}>{t}</li>)}
    </ul>
  ) : null}
</div>

          <div style={{ display: "grid", gap: 8 }}>
            <div style={metricRow}>
              <span style={{ color: "var(--muted)" }}>Word count</span>
              <b>{wc}</b>
            </div>
            <div style={metricRow}>
              <span style={{ color: "var(--muted)" }}>Avg sentence length</span>
              <b>{avgLen}</b>
            </div>
            <div style={metricRow}>
              <span style={{ color: "var(--muted)" }}>Filler words</span>
              <b>{fillers}</b>
            </div>
          </div>

          {repeated.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 900 }}>Repeated words</div>
              <div style={{ marginTop: 6, color: "var(--muted)", fontSize: 13 }}>
                {repeated.map(([w, c]) => (
                  <span key={w} style={{ marginRight: 10 }}>
                    <b style={{ color: "var(--text)" }}>{w}</b>×{c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {longSent.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 900 }}>Long sentences (split these)</div>
              <div style={{ marginTop: 6, color: "var(--muted)", fontSize: 13, display: "grid", gap: 6 }}>
                {longSent.map((x, i) => (
                  <div key={i} style={{ padding: 10, borderRadius: 12, border: "1px solid var(--border)", background: "var(--codeBg)" }}>
                    <div><b>{x.words} words</b></div>
                    <div style={{ marginTop: 6 }}>{x.sentence}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {passive.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 900 }}>Passive voice hints</div>
              <div style={{ marginTop: 6, color: "var(--muted)", fontSize: 13 }}>
                {passive.map((p, i) => (
                  <div key={i}>• {p}</div>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginTop: 12 }}>
            <div style={{ fontWeight: 900 }}>Quick improvements</div>
            <div style={{ marginTop: 6, color: "var(--muted)", fontSize: 13 }}>
              {suggestions.length === 0 ? "No major issues detected. Focus on clarity + structure." : (
                <ul style={{ margin: 0, paddingLeft: 16 }}>
                  {suggestions.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              )}
            </div>
          </div>

          <div style={{ marginTop: 14, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
            <div style={{ fontWeight: 900 }}>Self-score (0–20)</div>
            <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
              Tick what you satisfied. Score = {rubScore}/20.
            </div>

            <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
              <label style={checkRow}>
                <input type="checkbox" checked={rubric.structure} onChange={(e) => setRubric((r) => ({ ...r, structure: e.target.checked }))} />
                Structure (intro/body/conclusion)
              </label>
              <label style={checkRow}>
                <input type="checkbox" checked={rubric.relevance} onChange={(e) => setRubric((r) => ({ ...r, relevance: e.target.checked }))} />
                Relevant points only
              </label>
              <label style={checkRow}>
                <input type="checkbox" checked={rubric.clarity} onChange={(e) => setRubric((r) => ({ ...r, clarity: e.target.checked }))} />
                Clear + easy to read
              </label>
              <label style={checkRow}>
                <input type="checkbox" checked={rubric.grammar} onChange={(e) => setRubric((r) => ({ ...r, grammar: e.target.checked }))} />
                Grammar + punctuation OK
              </label>
              <label style={checkRow}>
                <input type="checkbox" checked={rubric.concision} onChange={(e) => setRubric((r) => ({ ...r, concision: e.target.checked }))} />
                Concise (no repetition)
              </label>
            </div>
          </div>
        </aside>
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

const btnPrimary: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--btn)",
  background: "var(--btn)",
  color: "var(--btnText)",
  fontWeight: 900,
  cursor: "pointer",
};

const btnGhost: React.CSSProperties = {
  ...btnPrimary,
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

const textarea: React.CSSProperties = {
  width: "100%",
  minHeight: 320,
  borderRadius: 14,
  border: "1px solid var(--border)",
  padding: 12,
  background: "var(--surface)",
  color: "var(--text)",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  fontSize: 14,
  lineHeight: 1.6,
};

const passage: React.CSSProperties = {
  marginTop: 10,
  padding: 12,
  borderRadius: 14,
  border: "1px solid var(--border)",
  background: "var(--codeBg)",
  lineHeight: 1.55,
  whiteSpace: "pre-wrap",
};

const metricRow: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  padding: "8px 10px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--codeBg)",
};

const checkRow: React.CSSProperties = {
  display: "flex",
  gap: 10,
  alignItems: "center",
  color: "var(--text)",
  fontWeight: 700,
};
