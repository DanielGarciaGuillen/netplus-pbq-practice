import type { LiveDnsQuery } from "./liveDns";

/** One command to type and grade. Shared shape between a single-step question and each step of a multi-step one. */
export interface TypingDrillStep {
  prompt: string;
  /** Acceptable answers (any one match passes) — compared case-insensitively with whitespace collapsed. */
  acceptedAnswers: string[];
  explanation: string;
  /** Illustrative example output shown after a correct answer — representative, not a live simulation. */
  sampleOutput?: string[];
  /**
   * If set, this step's output is a REAL live DNS-over-HTTPS lookup instead of a static
   * sample — the one command family a browser can genuinely execute (it's just an HTTPS fetch).
   */
  liveDnsQuery?: LiveDnsQuery;
}

export interface TypingDrillQuestion {
  id: string;
  /** Overall task description shown above the terminal — the umbrella prompt for multi-step questions. */
  prompt: string;
  /** Optional supporting context shown above the prompt. */
  context?: string;
  /**
   * A sequence of commands to type one after another (e.g. release, then renew) instead of a
   * single command. When present, the single-step fields below are ignored.
   */
  steps?: TypingDrillStep[];
  /** Single-step fields — required unless `steps` is set. */
  acceptedAnswers?: string[];
  explanation?: string;
  sampleOutput?: string[];
  liveDnsQuery?: LiveDnsQuery;
}

/** Normalizes a question into its ordered steps, whether it's single- or multi-step. */
export function getQuestionSteps(question: TypingDrillQuestion): TypingDrillStep[] {
  if (question.steps && question.steps.length > 0) return question.steps;
  return [
    {
      prompt: question.prompt,
      acceptedAnswers: question.acceptedAnswers ?? [],
      explanation: question.explanation ?? "",
      sampleOutput: question.sampleOutput,
      liveDnsQuery: question.liveDnsQuery,
    },
  ];
}

export interface TypingDrillSet {
  id: string;
  title: string;
  description: string;
  questions: TypingDrillQuestion[];
}
