export type Topic =
  | "Algorithms"
  | "Data Structures"
  | "String Manipulation"
  | "OOP";

export type Difficulty = "Easy" | "Medium" | "Hard";

// export type MCQ = {
//   id: string;
//   topic: Topic;
//   subtopic?: string;
//   difficulty?: Difficulty;
//   question: string;
//   options: [string, string, string, string]; // A,B,C,D
//   answerIndex: 0 | 1 | 2 | 3;
//   explanation?: string;
// };
export type MCQ = {
  id: string;
  topic: string;
  question: string;
  options: string[];
  answerIndex: number;

  // optional but recommended:
  explanation?: string | null;
  code?: { language: "java" | "text"; content: string } | null;
  difficulty?: "easy" | "medium" | "hard";
  source?: "manual" | "auto_syllabus";
  tags?: string[];
};


export type MockConfig = {
  total: number;
  distribution: Record<Topic, number>;
  marking: { correct: number; wrong: number; unattempted: number };
  durationMinutes: number;
};

export type GeneratedPaper = {
  paperId: string;
  createdAtISO: string;
  config: MockConfig;
  questions: MCQ[];
};
