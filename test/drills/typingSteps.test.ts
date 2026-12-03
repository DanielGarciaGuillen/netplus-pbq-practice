import { describe, it } from "vitest";

import { getQuestionSteps } from "@/drills/typing/types";
import type {
  MultiStepTypingDrillQuestion,
  SingleStepTypingDrillQuestion,
} from "@/drills/typing/types";

describe("getQuestionSteps", () => {
  it("wraps a single-step question's own fields into a one-element step array", ({ expect }) => {
    expect.assertions(4);
    const question: SingleStepTypingDrillQuestion = {
      id: "q1",
      prompt: "Show full IP config on Windows.",
      acceptedAnswers: ["ipconfig /all"],
      explanation: "Shows everything.",
      sampleOutput: ["line one"],
    };

    const steps = getQuestionSteps(question);

    expect(steps).toHaveLength(1);
    expect(steps[0]?.prompt).toBe("Show full IP config on Windows.");
    expect(steps[0]?.acceptedAnswers).toEqual(["ipconfig /all"]);
    expect(steps[0]?.sampleOutput).toEqual(["line one"]);
  });

  it("returns a multi-step question's explicit steps array, ignoring the umbrella prompt", ({
    expect,
  }) => {
    expect.assertions(3);
    const question: MultiStepTypingDrillQuestion = {
      id: "q2",
      prompt: "Force a new DHCP lease: release, then renew.",
      steps: [
        { prompt: "Release.", acceptedAnswers: ["ipconfig /release"], explanation: "Drops it." },
        { prompt: "Renew.", acceptedAnswers: ["ipconfig /renew"], explanation: "Gets a new one." },
      ],
    };

    const steps = getQuestionSteps(question);

    expect(steps).toHaveLength(2);
    expect(steps[0]?.acceptedAnswers).toEqual(["ipconfig /release"]);
    expect(steps[1]?.acceptedAnswers).toEqual(["ipconfig /renew"]);
  });

  it("preserves step order exactly as authored", ({ expect }) => {
    expect.assertions(1);
    const question: MultiStepTypingDrillQuestion = {
      id: "q3",
      prompt: "Three steps.",
      steps: [
        { prompt: "First.", acceptedAnswers: ["a"], explanation: "" },
        { prompt: "Second.", acceptedAnswers: ["b"], explanation: "" },
        { prompt: "Third.", acceptedAnswers: ["c"], explanation: "" },
      ],
    };

    const steps = getQuestionSteps(question);

    expect(steps.map((s) => s.prompt)).toEqual(["First.", "Second.", "Third."]);
  });
});
