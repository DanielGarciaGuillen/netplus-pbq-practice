export interface TypingDrillQuestion {
  id: string;
  prompt: string;
  /** Optional supporting context shown above the prompt. */
  context?: string;
  /** Acceptable answers (any one match passes) — compared case-insensitively with whitespace collapsed. */
  acceptedAnswers: string[];
  explanation: string;
}

export interface TypingDrillSet {
  id: string;
  title: string;
  description: string;
  questions: TypingDrillQuestion[];
}
