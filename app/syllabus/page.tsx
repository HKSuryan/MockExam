"use client";

import { useEffect, useMemo, useState } from "react";
import ThemeToggle from "@/app/components/ThemeToggle";
import { removeHighlight } from "@/lib/revisionStore";

import {
  addHighlight,
  getRevisionMap,
  toggleImportant,
  updateNotes,
  type RevisionBlock,
} from "@/lib/revisionStore";

type SyllabusBlock = {
  id: string;
  title: string;
  content: string;
  tags?: string[];
};

type SyllabusTopic = {
  name: string;
  blocks: SyllabusBlock[];
};

function getSelectedText() {
  if (typeof window === "undefined") return "";
  return window.getSelection()?.toString() || "";
}

export default function SyllabusPage() {
  const [topics, setTopics] = useState<SyllabusTopic[]>([]);
  const [activeTopic, setActiveTopic] = useState<string>("");
  const [q, setQ] = useState("");
  const [revMap, setRevMap] = useState<Record<string, RevisionBlock>>({});

  useEffect(() => {
    fetch("/data/it_syllabus.json")
      .then((r) => r.json())
      .then((data: SyllabusTopic[]) => {
        setTopics(data);
        setActiveTopic(data?.[0]?.name || "");
      })
      .catch(() => setTopics([]));
  }, []);

  useEffect(() => {
    setRevMap(getRevisionMap());
  }, []);

  const active = useMemo(() => topics.find((t) => t.name === activeTopic) || null, [topics, activeTopic]);

  const filteredBlocks = useMemo(() => {
    if (!active) return [];
    const needle = q.trim().toLowerCase();
    if (!needle) return active.blocks;

    return active.blocks.filter((b) => {
      const hay = (b.title + "\n" + b.content + "\n" + (b.tags || []).join(" ")).toLowerCase();
      return hay.includes(needle);
    });
  }, [active, q]);

  function defaultRevisionBlock(topic: string, b: SyllabusBlock): Omit<RevisionBlock, "updatedAtISO"> {
    const existing = revMap[b.id];
    return {
      blockId: b.id,
      topic,
      title: b.title,
      content: b.content,
      important: existing?.important ?? false,
      notes: existing?.notes ?? "",
      highlights: existing?.highlights ?? [],
    };
  }

  function onToggleImportant(topic: string, b: SyllabusBlock) {
    const next = toggleImportant(b.id, defaultRevisionBlock(topic, b));
    setRevMap(next);
  }

  function onNotesChange(topic: string, b: SyllabusBlock, notes: string) {
    const next = updateNotes(b.id, notes, defaultRevisionBlock(topic, b));
    setRevMap(next);
  }

  function onAddHighlight(topic: string, b: SyllabusBlock) {
    const sel = getSelectedText();
    const next = addHighlight(b.id, sel, defaultRevisionBlock(topic, b));
    setRevMap(next);
  }

  return (
    <main style={page}>
      <div style={topBar}>
        <div>
          <h1 style={{ margin: 0 }}>SEBI IT — Complete Syllabus Notes</h1>
          <div style={{ color: "var(--muted)", marginTop: 4 }}>
            Mark important • Highlight selections • Add notes • Build Quick Revision automatically
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <ThemeToggle />
          <a href="/revision" style={btnPrimaryLink}>Quick Revision</a>
          <a href="/" style={btnGhostLink}>Home</a>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 14, marginTop: 16 }}>
        <aside style={sidebar}>
          <div style={{ fontWeight: 900, marginBottom: 10 }}>Topics</div>

          {topics.map((t) => (
            <button
              key={t.name}
              onClick={() => setActiveTopic(t.name)}
              style={{
                ...sideBtn,
                background: activeTopic === t.name ? "var(--btn)" : "transparent",
                color: activeTopic === t.name ? "var(--btnText)" : "var(--text)",
                borderColor: activeTopic === t.name ? "var(--btn)" : "var(--border)",
              }}
            >
              {t.name}
            </button>
          ))}

          <div style={{ marginTop: 12, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
            <div style={{ fontWeight: 900, marginBottom: 8 }}>Search in this topic</div>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search keywords, tags…"
              style={input}
            />
          </div>

          <div style={{ marginTop: 12, borderTop: "1px solid var(--border)", paddingTop: 12, color: "var(--muted)", fontSize: 13 }}>
            Tip: Select any text in a block, then click <b style={{ color: "var(--text)" }}>Highlight selection</b>.
          </div>
        </aside>

        <section style={{ display: "grid", gap: 12 }}>
          {!active ? (
            <div style={card}>No syllabus loaded.</div>
          ) : (
            <>
              <div style={card}>
                <div style={{ fontWeight: 900, fontSize: 18 }}>{active.name}</div>
                <div style={{ color: "var(--muted)", marginTop: 6 }}>
                  Showing <b style={{ color: "var(--text)" }}>{filteredBlocks.length}</b> blocks
                </div>
              </div>

              {filteredBlocks.map((b) => {
                const saved = revMap[b.id];
                const important = !!saved?.important;
                const notes = saved?.notes ?? "";

                return (
                  <div key={b.id} style={card}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: 16 }}>{b.title}</div>
                        {b.tags?.length ? (
                          <div style={{ marginTop: 6, color: "var(--muted)", fontSize: 12 }}>
                            Tags: {b.tags.join(", ")}
                          </div>
                        ) : null}
                      </div>

                      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                        <button onClick={() => onAddHighlight(active.name, b)} style={btnGhost}>
                          Highlight selection
                        </button>
                        <button onClick={() => onToggleImportant(active.name, b)} style={important ? btnPrimary : btnGhost}>
                          {important ? "★ Important" : "☆ Mark important"}
                        </button>
                      </div>
                    </div>

                    <pre style={content}>{b.content}</pre>
                    {saved?.highlights?.length ? (
  <div style={{ marginTop: 12 }}>
    <div style={{ fontWeight: 900, marginBottom: 6 }}>Highlights</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {saved.highlights.map((h) => (
        <div key={h.id} style={chip}>
          <span style={{ whiteSpace: "pre-wrap" }}>{h.text}</span>
          <button
            onClick={() => {
              const next = removeHighlight(b.id, h.id);
              setRevMap(next);
            }}
            style={chipBtn}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  </div>
) : null}


                    <div style={{ marginTop: 12 }}>
                      <div style={{ fontWeight: 900, marginBottom: 6 }}>Your notes</div>
                      <textarea
                        value={notes}
                        onChange={(e) => onNotesChange(active.name, b, e.target.value)}
                        placeholder="Write your own notes/tricks/mistakes here…"
                        style={textarea}
                      />
                      <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6 }}>
                        Saved to Quick Revision automatically.
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </section>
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

const sidebar: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 14,
  background: "var(--surface)",
  padding: 14,
  height: "fit-content",
};

const sideBtn: React.CSSProperties = {
  width: "100%",
  textAlign: "left",
  padding: 10,
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "transparent",
  color: "var(--text)",
  fontWeight: 900,
  cursor: "pointer",
  marginBottom: 8,
};

const card: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 14,
  background: "var(--surface)",
  padding: 14,
};

const content: React.CSSProperties = {
  marginTop: 10,
  whiteSpace: "pre-wrap",
  lineHeight: 1.65,
  background: "var(--codeBg)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  padding: 12,
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  fontSize: 13.5,
};

const input: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  color: "var(--text)",
  fontWeight: 700,
};

const textarea: React.CSSProperties = {
  width: "100%",
  minHeight: 90,
  padding: 12,
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  color: "var(--text)",
  lineHeight: 1.5,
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
const chip: React.CSSProperties = {
  display: "flex",
  gap: 8,
  alignItems: "center",
  padding: "8px 10px",
  borderRadius: 999,
  border: "1px solid var(--border)",
  background: "var(--codeBg)",
  maxWidth: "100%",
};

const chipBtn: React.CSSProperties = {
  border: "1px solid var(--border)",
  background: "transparent",
  color: "var(--text)",
  borderRadius: 999,
  width: 26,
  height: 26,
  cursor: "pointer",
  fontWeight: 900,
};
