import type { GeneratedPaper } from "./types";

export type AttemptState = {
  // questionId -> selected option index (0-3) or null
  answers: Record<string, number | null>;
  // questionId -> marked for review
  review: Record<string, boolean>;
};

export type ScoreBreakdown = {
  correct: number;
  wrong: number;
  unattempted: number;
  score: number;
  maxScore: number;
};

export function scorePaper(paper: GeneratedPaper, attempt: AttemptState): ScoreBreakdown {
  const { correct: plus, wrong: minus, unattempted: zero } = paper.config.marking;

  let correct = 0;
  let wrong = 0;
  let unattempted = 0;

  for (const q of paper.questions) {
    const ans = attempt.answers[q.id];
    if (ans === null || ans === undefined) {
      unattempted++;
    } else if (ans === q.answerIndex) {
      correct++;
    } else {
      wrong++;
    }
  }

  const score = correct * plus + wrong * minus + unattempted * zero;
  const maxScore = paper.questions.length * plus;

  return { correct, wrong, unattempted, score, maxScore };
}

export function topicWise(paper: GeneratedPaper, attempt: AttemptState) {
  const map: Record<string, { total: number; correct: number; wrong: number; unattempted: number }> = {};

  for (const q of paper.questions) {
    if (!map[q.topic]) map[q.topic] = { total: 0, correct: 0, wrong: 0, unattempted: 0 };
    map[q.topic].total++;

    const ans = attempt.answers[q.id];
    if (ans === null || ans === undefined) map[q.topic].unattempted++;
    else if (ans === q.answerIndex) map[q.topic].correct++;
    else map[q.topic].wrong++;
  }

  return map;
}
