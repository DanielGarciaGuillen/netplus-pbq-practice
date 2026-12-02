import { describe, it } from "vitest";

import { gradeVlsm } from "@/exercises/vlsm/grader";
import { vlsmAnswerKey, vlsmExercise } from "@/exercises/vlsm/exercise";
import type { VlsmUserAnswers } from "@/exercises/types";

function answersFromKey(): VlsmUserAnswers {
  return Object.fromEntries(Object.entries(vlsmAnswerKey).map(([id, a]) => [id, { ...a }]));
}

describe("gradeVlsm", () => {
  it("fails everything when nothing is filled in", ({ expect }) => {
    expect.assertions(1);
    const result = gradeVlsm(vlsmExercise, {});
    expect(result.passed).toBe(false);
  });

  it("passes with the correct answer key", ({ expect }) => {
    expect.assertions(1);
    const result = gradeVlsm(vlsmExercise, answersFromKey());
    expect(result.passed).toBe(true);
  });

  it("catches the classic kiosks broadcast trap (.224 instead of .223)", ({ expect }) => {
    expect.assertions(2);
    const answers = answersFromKey();
    answers.kiosks = { ...answers.kiosks, broadcast: "192.168.40.224" };
    const result = gradeVlsm(vlsmExercise, answers);
    const kiosksCheck = result.checks.find((c) => c.segmentId === "kiosks");
    expect(kiosksCheck?.pass).toBe(false);
    expect(kiosksCheck?.explanation).toContain("next");
  });
});
