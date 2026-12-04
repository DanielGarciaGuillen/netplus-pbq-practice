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
   * What the output's fields actually mean, shown alongside it after a correct answer — reading
   * a result is as much a tested skill as recalling the command. Only worth setting when the
   * output has non-obvious fields; trivial one-line output doesn't need it.
   */
  outputExplanation?: string;
  /**
   * If set, this step's output is a REAL live DNS-over-HTTPS lookup instead of a static
   * sample — the one command family a browser can genuinely execute (it's just an HTTPS fetch).
   */
  liveDnsQuery?: LiveDnsQuery;
}

interface TypingDrillQuestionBase {
  id: string;
  /** Optional supporting context shown above the prompt. */
  context?: string;
}

/** A question that's just one command — its own fields double as that command's step. */
export type SingleStepTypingDrillQuestion = TypingDrillQuestionBase & TypingDrillStep;

/**
 * A question made of several commands typed one after another (e.g. release, then renew).
 * `prompt` here is the umbrella task description; each step carries its own sub-prompt.
 */
export interface MultiStepTypingDrillQuestion extends TypingDrillQuestionBase {
  prompt: string;
  steps: [TypingDrillStep, ...TypingDrillStep[]];
}

export type TypingDrillQuestion = SingleStepTypingDrillQuestion | MultiStepTypingDrillQuestion;

/** Normalizes a question into its ordered steps, whether it's single- or multi-step. */
export function getQuestionSteps(question: TypingDrillQuestion): TypingDrillStep[] {
  return "steps" in question ? question.steps : [question];
}

export interface TypingDrillSet {
  id: string;
  title: string;
  description: string;
  questions: TypingDrillQuestion[];
}
