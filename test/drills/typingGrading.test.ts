import { describe, it } from "vitest";

import { isTypedAnswerCorrect } from "@/drills/typing/grading";
import type { TypingDrillQuestion } from "@/drills/typing/types";

const question: TypingDrillQuestion = {
  id: "q1",
  prompt: "Show full IP config on Windows.",
  acceptedAnswers: ["ipconfig /all"],
  explanation: "",
};

describe("isTypedAnswerCorrect", () => {
  it("matches an exact answer", ({ expect }) => {
    expect.assertions(1);
    expect(isTypedAnswerCorrect(question, "ipconfig /all")).toBe(true);
  });

  it("is case-insensitive", ({ expect }) => {
    expect.assertions(1);
    expect(isTypedAnswerCorrect(question, "IPCONFIG /ALL")).toBe(true);
  });

  it("collapses extra whitespace", ({ expect }) => {
    expect.assertions(1);
    expect(isTypedAnswerCorrect(question, "ipconfig    /all")).toBe(true);
  });

  it("ignores leading/trailing whitespace", ({ expect }) => {
    expect.assertions(1);
    expect(isTypedAnswerCorrect(question, "  ipconfig /all  ")).toBe(true);
  });

  it("rejects a wrong answer", ({ expect }) => {
    expect.assertions(1);
    expect(isTypedAnswerCorrect(question, "ipconfig /renew")).toBe(false);
  });

  it("rejects an empty answer", ({ expect }) => {
    expect.assertions(1);
    expect(isTypedAnswerCorrect(question, "   ")).toBe(false);
  });

  it("accepts any one of multiple accepted answers", ({ expect }) => {
    expect.assertions(2);
    const multi: TypingDrillQuestion = {
      ...question,
      acceptedAnswers: ["ip addr", "ip a"],
    };
    expect(isTypedAnswerCorrect(multi, "ip a")).toBe(true);
    expect(isTypedAnswerCorrect(multi, "ip addr")).toBe(true);
  });
});
