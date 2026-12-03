export interface TypingDrillQuestion {
  id: string;
  prompt: string;
  /** Optional supporting context shown above the prompt. */
  context?: string;
  /** Acceptable answers (any one match passes) — compared case-insensitively with whitespace collapsed. */
  acceptedAnswers: string[];
  explanation: string;
  /** Illustrative example output shown after a correct answer — representative, not a live simulation. */
  sampleOutput?: string[];
  /**
   * If set, this question's output is a REAL live DNS-over-HTTPS lookup instead of a static
   * sample — the one command family a browser can genuinely execute (it's just an HTTPS fetch).
   */
  liveDnsQuery?: { domain: string; server?: "8.8.8.8" | "1.1.1.1" };
}

export interface TypingDrillSet {
  id: string;
  title: string;
  description: string;
  questions: TypingDrillQuestion[];
}
