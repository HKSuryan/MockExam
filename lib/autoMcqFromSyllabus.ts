import type { MCQ } from "@/lib/types";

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

function pick<T>(arr: T[], n: number) {
  const copy = [...arr];
  copy.sort(() => Math.random() - 0.5);
  return copy.slice(0, n);
}

function cleanLine(s: string) {
  return s.replace(/\s+/g, " ").trim();
}

function extractFacts(content: string) {
  // Extract short “fact-like” lines:
  // - lines with ":" (definitions)
  // - lines containing "O(" (complexity)
  // - lines containing "=>" (example mapping)
  const lines = content.split("\n").map(cleanLine).filter(Boolean);

  const facts = lines.filter((l) => {
    if (l.length < 8 || l.length > 140) return false;
    if (l.includes("MCQ angles")) return false;
    if (l.match(/\bO\([^)]+\)/)) return true;
    if (l.includes(":")) return true;
    if (l.includes("=>")) return true;
    if (l.startsWith("- ")) return true;
    return false;
  });

  return facts.slice(0, 30);
}

function makeOptions(correct: string) {
  // Creates distractors by slight perturbations (safe, but simple)
  const c = correct;

  const o = new Set<string>();
  o.add(c);

  const variants = [
    c.replace(/\bO\(n\)\b/g, "O(n^2)"),
    c.replace(/\bO\(n\^2\)\b/g, "O(n log n)"),
    c.replace(/\bO\(n log n\)\b/g, "O(n^2)"),
    c.replace(/\bStable ✓\b/g, "Stable ✗"),
    c.replace(/\bStable ✗\b/g, "Stable ✓"),
    c.replace(/\bIn-place ✓\b/g, "In-place ✗"),
    c.replace(/\bIn-place ✗\b/g, "In-place ✓"),
    c.replace(/\bstart inclusive\b/g, "start exclusive"),
    c.replace(/\bend exclusive\b/g, "end inclusive"),
    c.replace(/\breturns -1\b/g, "returns 0"),
  ].map(cleanLine);

  for (const v of variants) if (v && v !== c) o.add(v);

  // fallback generic distractors
  const fallback = [
    "It always works on unsorted input.",
    "It guarantees constant time in worst case.",
    "It uses O(n) extra space in all cases.",
    "It is always stable and in-place.",
  ];

  for (const f of fallback) o.add(f);

  const opts = Array.from(o).slice(0, 4);
  // Ensure 4 options
  while (opts.length < 4) opts.push(fallback[opts.length % fallback.length]);

  // shuffle options while tracking correct index
  const shuffled = [...opts].sort(() => Math.random() - 0.5);
  const answerIndex = shuffled.indexOf(c);
  return { options: shuffled, answerIndex: Math.max(0, answerIndex) };
}

function toMCQ(topic: string, block: SyllabusBlock, fact: string, idx: number): MCQ {
  const correct = fact;

  const question = `In ${topic} (${block.title}), which statement is correct?`;
  const { options, answerIndex } = makeOptions(correct);

  return {
    id: `auto_${block.id}_${idx}`,
    topic,
    question,
    options,
    answerIndex,
    explanation:
      `From syllabus block: "${block.title}".\n\nCorrect statement:\n${correct}\n\nTip: These are direct fact-based MCQs. Re-read this block and mark it important if you miss it.`,
    difficulty: "easy",
    source: "auto_syllabus",
    tags: block.tags || [],
    code: null,
  };
}

export function buildAutoMcqBank(syllabus: SyllabusTopic[], perTopic = 25): MCQ[] {
  const out: MCQ[] = [];

  for (const t of syllabus) {
    const factsPool: Array<{ block: SyllabusBlock; fact: string }> = [];

    for (const b of t.blocks) {
      const facts = extractFacts(b.content);
      for (const f of facts) factsPool.push({ block: b, fact: f });
    }

    const picked = pick(factsPool, perTopic);
    picked.forEach((x, i) => out.push(toMCQ(t.name, x.block, x.fact, i)));
  }

  // Final shuffle
  return out.sort(() => Math.random() - 0.5);
}
