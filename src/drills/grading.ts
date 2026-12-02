import type { DrillQuestion, DrillSet } from "./types";

export function isCorrectAnswer(question: DrillQuestion, selectedIndex: number): boolean {
  return selectedIndex === question.correctIndex;
}

export interface DrillScore {
  correct: number;
  total: number;
}

export function scoreDrill(drillSet: DrillSet, answers: Record<string, number>): DrillScore {
  let correct = 0;
  for (const question of drillSet.questions) {
    const selected = answers[question.id];
    if (selected !== undefined && isCorrectAnswer(question, selected)) correct++;
  }
  return { correct, total: drillSet.questions.length };
}
