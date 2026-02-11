"use client";

import { useEffect, useMemo, useState } from "react";
import ThemeToggle from "@/app/components/ThemeToggle";
import {
  getRevisionMap,
  removeBlock,
  removeHighlight,
  type RevisionBlock,
} from "@/lib/revisionStore";

export default function RevisionPage() {
  const [map, setMap] = useState<Record<string, RevisionBlock>>({});
  const [filter, setFilter] = useState<"ALL" | "IMPORTANT">("IMPORTANT");
  const [q, setQ] = useState("");

  useEffect(() => {
    setMap(getRevisionMap());
  }, []);

  const blocks = useMemo(() => {
    const arr = Object.values(map);
    const needle = q.trim().toLowerCase();

    return arr
      .filter((b) => (filter === "IMPORTANT" ? b.important : true))
      .filter((b) => {
        if (!needle) return true;
        const hay = (b.topic + "\n" + b.title + "\n" + b.content + "\n" + b.notes).toLowerCase();
        return hay.includes(needle);
      })
      .sort((a, b) => (b.updatedAtISO || "").localeCompare(a.updatedAtISO || ""));
  }, [map, filter, q]);

  function onRemove(blockId: string) {
    const next = removeBlock(blockId);
    setMap(next);
  }

  function onRemoveHL(blockId: string, hlId: string) {
    const next = removeHighlight(blockId, hlId);
    setMap(next);
  }

  return (
    <main style={page}>
      <div style={topBar}>
        <div>
          <h1 style={{ margin: 0 }}>Quick Revision</h1>
          <div style={{ color: "var(--muted)", marginTop: 4 }}>
            Your marked-important blocks + highlights + notes
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <ThemeToggle />
          <a href="/syllabus" style={btnPrimaryLink}>Back to Syllabus</a>
          <a href="/" style={btnGhostLink}>Home</a>
        </div>
      </div>

      <section style={{ ...card, marginTop: 14 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <select value={filter} onChange={(e) => setFilter(e.target.value as any)} style={select}>
            <option value="IMPORTANT">Important only</option>
            <option value="ALL">All saved</option>
          </select>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search in revision…"
            style={input}
          />

          <div style={{ marginLeft: "auto", color: "var(--muted)" }}>
            Showing <b style={{ color: "var(--text)" }}>{blocks.length}</b>
          </div>
        </div>
      </section>

      <div style={{ marginTop: 12, display: "grid", gap: 12 }}>
        {blocks.length === 0 ? (
          <div style={card}>
            No revision content yet. Go to <b>/syllabus</b> and mark blocks important / highlight text.
          </div>
        ) : (
          blocks.map((b) => (
            <section key={b.blockId} style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontWeight: 900 }}>
                    {b.important ? "★ " : ""}{b.title}
                  </div>
                  <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
                    Topic: <b style={{ color: "var(--text)" }}>{b.topic}</b> · Updated:{" "}
                    <b style={{ color: "var(--text)" }}>{new Date(b.updatedAtISO).toLocaleString()}</b>
                  </div>
                </div>

                <button onClick={() => onRemove(b.blockId)} style={btnDanger}>
                  Remove
                </button>
              </div>

              {b.highlights?.length ? (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 900, marginBottom: 6 }}>Highlights</div>
                  <div style={{ display: "grid", gap: 8 }}>
                    {b.highlights.map((h) => (
                      <div key={h.id} style={hlCard}>
                        <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{h.text}</div>
                        <button onClick={() => onRemoveHL(b.blockId, h.id)} style={hlRemove}>
                          Remove highlight
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div style={{ marginTop: 12 }}>
                <div style={{ fontWeight: 900, marginBottom: 6 }}>Notes</div>
                <div style={{ color: "var(--muted)", whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                  {b.notes?.trim() ? b.notes : "—"}
                </div>
              </div>

              <div style={{ marginTop: 12 }}>
                <div style={{ fontWeight: 900, marginBottom: 6 }}>Core Content</div>
                <pre style={content}>{b.content}</pre>
              </div>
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
  minWidth: 260,
};

const content: React.CSSProperties = {
  whiteSpace: "pre-wrap",
  lineHeight: 1.65,
  background: "var(--codeBg)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  padding: 12,
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  fontSize: 13.5,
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

const btnPrimaryLink: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--btn)",
  background: "var(--btn)",
  color: "var(--btnText)",
  fontWeight: 900,
  textDecoration: "none",
  display: "inline-block",
};

const btnGhostLink: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "transparent",
  color: "var(--text)",
  fontWeight: 900,
  textDecoration: "none",
  display: "inline-block",
};

const hlCard: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 12,
  background: "var(--surface)",
  padding: 10,
};

const hlRemove: React.CSSProperties = {
  marginTop: 8,
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "transparent",
  color: "var(--text)",
  fontWeight: 900,
  cursor: "pointer",
};
