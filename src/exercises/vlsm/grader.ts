import type { VlsmAnswer, VlsmExercise, VlsmResult, VlsmUserAnswers } from "../types";
import { vlsmAnswerKey } from "./exercise";

function normalize(value: string | undefined): string {
  return (value ?? "").trim();
}

function fieldsMatch(given: Partial<VlsmAnswer>, expected: VlsmAnswer): boolean {
  return (
    normalize(given.network) === expected.network &&
    Number(given.prefix) === expected.prefix &&
    normalize(given.first) === expected.first &&
    normalize(given.last) === expected.last &&
    normalize(given.broadcast) === expected.broadcast
  );
}

export function gradeVlsm(exercise: VlsmExercise, answers: VlsmUserAnswers): VlsmResult {
  const checks = exercise.segments.map((segment) => {
    const expected = vlsmAnswerKey[segment.id];
    const given = answers[segment.id] ?? {};
    const pass = fieldsMatch(given, expected);
    let explanation = `Correct: ${expected.network}/${expected.prefix}, ${expected.first}-${expected.last}, broadcast ${expected.broadcast}.`;
    if (!pass && normalize(given.broadcast) !== expected.broadcast && segment.id === "kiosks") {
      explanation =
        `The classic mistake: the /27 broadcast is ${expected.broadcast}, not .224 — ` +
        "192 + 32 = 224 is the start of the *next* network, not this one's broadcast.";
    } else if (!pass) {
      explanation = `Not quite — correct answer is ${expected.network}/${expected.prefix}, first ${expected.first}, last ${expected.last}, broadcast ${expected.broadcast}.`;
    }
    return { segmentId: segment.id, label: segment.label, pass, explanation };
  });
  return { checks, passed: checks.every((c) => c.pass) };
}
