import type { TypingDrillStep } from "./types";

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function isTypedAnswerCorrect(step: TypingDrillStep, typed: string): boolean {
  const normalizedTyped = normalize(typed);
  if (normalizedTyped.length === 0) return false;
  return step.acceptedAnswers.some((answer) => normalize(answer) === normalizedTyped);
}
