export type EssayScore = {
  score20: number;
  breakdown: {
    structure: number;
    clarity: number;
    concision: number;
    grammarProxy: number;
    relevanceProxy: number;
  };
  tips: string[];
};

function wc(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function paragraphCount(text: string) {
  return text.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).length;
}

function avgSentenceLen(text: string) {
  const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  if (!sentences.length) return 0;
  const words = wc(text);
  return words / sentences.length;
}

function hasTransitions(text: string) {
  const t = text.toLowerCase();
  const markers = ["however", "therefore", "moreover", "first", "second", "finally", "in conclusion", "on the other hand"];
  return markers.filter(m => t.includes(m)).length;
}

function grammarProxy(text: string) {
  // Not real grammar checking (offline), but strong proxy:
  // - sentence punctuation presence
  // - too many ALL CAPS
  // - repeated "!!", "??"
  const badCaps = (text.match(/[A-Z]{6,}/g) || []).length;
  const badPunct = (text.match(/!!+|\?\?+/g) || []).length;
  const hasPeriods = (text.match(/[.!?]/g) || []).length;

  let score = 5;
  if (hasPeriods < 3) score -= 2;
  if (badCaps >= 1) score -= 1;
  if (badPunct >= 1) score -= 1;

  return Math.max(0, Math.min(5, score));
}

export function scoreEssayAuto(text: string, mode: "essay" | "precis"): EssayScore {
  const words = wc(text);
  const paras = paragraphCount(text);
  const avgLen = avgSentenceLen(text);
  const trans = hasTransitions(text);

  // Structure (0-5)
  let structure = 0;
  if (mode === "essay") {
    structure = paras >= 3 ? 5 : paras === 2 ? 3 : paras === 1 ? 1 : 0;
  } else {
    // precis: usually 1 paragraph is fine, but must be complete
    structure = words >= 90 ? 5 : words >= 60 ? 3 : 1;
  }

  // Clarity (0-4)
  let clarity = 4;
  if (avgLen > 22) clarity -= 1;
  if (avgLen > 28) clarity -= 1;
  if (trans === 0 && mode === "essay") clarity -= 1;
  clarity = Math.max(0, clarity);

  // Concision (0-4)
  let concision = 4;
  if (mode === "precis") {
    if (words > 170) concision -= 2;
    if (words > 220) concision -= 4;
  } else {
    if (words > 520) concision -= 2;
    if (words > 650) concision -= 4;
  }
  if (words < (mode === "essay" ? 160 : 90)) concision -= 1;
  concision = Math.max(0, concision);

  // Grammar proxy (0-5)
  const gp = grammarProxy(text);

  // Relevance proxy (0-2): simple — penalize if too short / no transitions / no keywords
  let relevance = 2;
  if (words < (mode === "essay" ? 140 : 85)) relevance -= 1;
  if (mode === "essay" && trans === 0) relevance -= 1;
  relevance = Math.max(0, relevance);

  const score20 = structure + clarity + concision + gp + relevance;

  const tips: string[] = [];
  if (structure <= 3 && mode === "essay") tips.push("Use 3 paragraphs: intro → 2 body points → conclusion.");
  if (avgLen > 22) tips.push("Split long sentences; aim 12–18 words average.");
  if (mode === "precis" && words > 170) tips.push("Precis is too long; target 120–150 words.");
  if (trans === 0 && mode === "essay") tips.push("Add connectors: however, therefore, moreover, in conclusion.");
  if (gp <= 3) tips.push("Improve punctuation: short sentences, full stops, avoid !!/?? and ALL CAPS.");

  return {
    score20,
    breakdown: { structure, clarity, concision, grammarProxy: gp, relevanceProxy: relevance },
    tips,
  };
}
