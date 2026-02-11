import type { GeneratedPaper, MCQ, MockConfig, Topic } from "./types";

function pickRandom<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Generates a paper with exact distribution per topic.
 * If a topic has fewer questions in bank than required, it samples WITH replacement.
 */
export function generatePaper(bank: MCQ[], config: MockConfig): GeneratedPaper {
  const questions: MCQ[] = [];
  const topics = Object.keys(config.distribution) as Topic[];

  for (const topic of topics) {
    const need = config.distribution[topic];
    const pool = bank.filter((q) => q.topic === topic);

    if (pool.length === 0) {
      throw new Error(`No questions found in bank for topic: ${topic}`);
    }

    // sample (with replacement if needed)
    for (let i = 0; i < need; i++) {
      const q = pickRandom(pool);
      // clone with unique id so duplicates don't overwrite answers
      questions.push({ ...q, id: `${q.id}__${topic}__${i}` });
    }
  }

  const paperId = `SEBI_IT_${Date.now()}`;
  return {
    paperId,
    createdAtISO: new Date().toISOString(),
    config,
    questions: shuffle(questions),
  };
}
