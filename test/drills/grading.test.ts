import { describe, it } from "vitest";

import { isCorrectAnswer, scoreDrill } from "@/drills/grading";
import type { DrillSet } from "@/drills/types";

const drillSet: DrillSet = {
  id: "test-drill",
  title: "Test drill",
  description: "",
  questions: [
    { id: "q1", prompt: "1+1?", options: ["1", "2", "3"], correctIndex: 1, explanation: "" },
    { id: "q2", prompt: "2+2?", options: ["3", "4", "5"], correctIndex: 1, explanation: "" },
  ],
};

describe("isCorrectAnswer", () => {
  it("is true when the selected index matches the correct index", ({ expect }) => {
    expect.assertions(1);
    expect(isCorrectAnswer(drillSet.questions[0], 1)).toBe(true);
  });

  it("is false when the selected index doesn't match", ({ expect }) => {
    expect.assertions(1);
    expect(isCorrectAnswer(drillSet.questions[0], 0)).toBe(false);
  });
});

describe("scoreDrill", () => {
  it("counts only correctly-answered questions", ({ expect }) => {
    expect.assertions(1);
    const score = scoreDrill(drillSet, { q1: 1, q2: 0 });
    expect(score).toEqual({ correct: 1, total: 2 });
  });

  it("ignores unanswered questions rather than counting them wrong", ({ expect }) => {
    expect.assertions(1);
    const score = scoreDrill(drillSet, { q1: 1 });
    expect(score).toEqual({ correct: 1, total: 2 });
  });

  it("scores zero when nothing has been answered", ({ expect }) => {
    expect.assertions(1);
    expect(scoreDrill(drillSet, {})).toEqual({ correct: 0, total: 2 });
  });
});
