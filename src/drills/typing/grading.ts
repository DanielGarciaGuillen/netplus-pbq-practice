import type { TypingDrillQuestion } from "./types";

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function isTypedAnswerCorrect(question: TypingDrillQuestion, typed: string): boolean {
  const normalizedTyped = normalize(typed);
  if (normalizedTyped.length === 0) return false;
  return question.acceptedAnswers.some((answer) => normalize(answer) === normalizedTyped);
}
