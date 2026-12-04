import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, it } from "vitest";

import type { TypingDrillSet } from "@/drills/typing/types";
import { useTypingDrillSession } from "@/state/useTypingDrillSession";

const drillSet: TypingDrillSet = {
  id: "test-drill",
  title: "Test drill",
  description: "",
  questions: [
    {
      id: "single",
      prompt: "Ping the host.",
      acceptedAnswers: ["ping 8.8.8.8"],
      explanation: "Sends an echo request.",
    },
    {
      id: "multi",
      prompt: "Force a new DHCP lease.",
      steps: [
        { prompt: "Release.", acceptedAnswers: ["ipconfig /release"], explanation: "Drops it." },
        { prompt: "Renew.", acceptedAnswers: ["ipconfig /renew"], explanation: "Gets a new one." },
      ],
    },
  ],
};

function storageKey(drillSetId: string): string {
  return `netplus-pbq-practice:typing-drill:${drillSetId}`;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  window.localStorage.clear();
});

describe("useTypingDrillSession", () => {
  it("submitting both steps of a multi-step question completes it and scores it correct", ({
    expect,
  }) => {
    expect.assertions(4);
    const { result } = renderHook(() => useTypingDrillSession(drillSet));

    act(() => result.current.next()); // move to the "multi" question
    expect(result.current.currentQuestion?.id).toBe("multi");

    act(() => result.current.setDraft("ipconfig /release"));
    act(() => result.current.submitStep());
    expect(result.current.isQuestionComplete).toBe(false);

    act(() => result.current.continueToNextStep());
    act(() => result.current.setDraft("ipconfig /renew"));
    act(() => result.current.submitStep());

    expect(result.current.isQuestionComplete).toBe(true);
    expect(result.current.score).toEqual({ correct: 1, answered: 1, total: 2 });
  });

  it("scores a multi-step question with one wrong step as incorrect, not merely unanswered", ({
    expect,
  }) => {
    expect.assertions(1);
    const { result } = renderHook(() => useTypingDrillSession(drillSet));

    act(() => result.current.next());
    act(() => result.current.setDraft("ipconfig /release"));
    act(() => result.current.submitStep());
    act(() => result.current.continueToNextStep());
    act(() => result.current.setDraft("wrong command"));
    act(() => result.current.submitStep());

    expect(result.current.score).toEqual({ correct: 0, answered: 1, total: 2 });
  });

  it("keeps the just-submitted step displayed (with its own feedback) until continued", ({
    expect,
  }) => {
    expect.assertions(3);
    const { result } = renderHook(() => useTypingDrillSession(drillSet));

    act(() => result.current.next());
    act(() => result.current.setDraft("ipconfig /release"));
    act(() => result.current.submitStep());

    // The step just answered stays on screen — not the next, still-blank one — so its
    // explanation/output can actually be shown.
    expect(result.current.displayStepIndex).toBe(0);
    expect(result.current.isDisplayStepAnswered).toBe(true);
    expect(result.current.canContinueToNextStep).toBe(true);
  });

  it("rejects an empty submission instead of recording a blank answer for the step", ({
    expect,
  }) => {
    expect.assertions(2);
    const { result } = renderHook(() => useTypingDrillSession(drillSet));

    act(() => result.current.next());
    act(() => result.current.setDraft("ipconfig /release"));
    act(() => result.current.submitStep());
    act(() => result.current.continueToNextStep());

    // Draft is empty here (cleared by the previous submit) — a stray second Enter/Submit must
    // not record "" as step 2's answer.
    act(() => result.current.submitStep());

    expect(result.current.isQuestionComplete).toBe(false);
    expect(result.current.displayStepIndex).toBe(1);
  });

  it("lets a wrong answer be corrected by retyping, without needing retryCurrent", ({ expect }) => {
    expect.assertions(6);
    const { result } = renderHook(() => useTypingDrillSession(drillSet));

    act(() => result.current.setDraft("ping 1.1.1.1")); // wrong
    act(() => result.current.submitStep());

    expect(result.current.isDisplayStepAnswered).toBe(true);
    expect(result.current.isDisplayStepCorrect).toBe(false);
    expect(result.current.isDisplayStepLocked).toBe(false); // stays editable, not locked

    act(() => result.current.setDraft("ping 8.8.8.8")); // retype directly, no retryCurrent
    act(() => result.current.submitStep());

    expect(result.current.isDisplayStepCorrect).toBe(true);
    expect(result.current.isDisplayStepLocked).toBe(true);
    // The question has exactly one step — the correction overwrote it in place rather than
    // appending a second entry, so it now counts as correctly answered.
    expect(result.current.score).toEqual({ correct: 1, answered: 1, total: 2 });
  });

  it("retryCurrent clears only the current question's answers", ({ expect }) => {
    expect.assertions(3);
    const { result } = renderHook(() => useTypingDrillSession(drillSet));

    // Complete the first question.
    act(() => result.current.setDraft("ping 8.8.8.8"));
    act(() => result.current.submitStep());

    // Move to and complete the second (multi-step) question.
    act(() => result.current.next());
    act(() => result.current.setDraft("ipconfig /release"));
    act(() => result.current.submitStep());
    act(() => result.current.continueToNextStep());
    act(() => result.current.setDraft("ipconfig /renew"));
    act(() => result.current.submitStep());
    expect(result.current.isQuestionComplete).toBe(true);

    // Retry the current (second) question only.
    act(() => result.current.retryCurrent());
    expect(result.current.isQuestionComplete).toBe(false);

    act(() => result.current.prev());
    expect(result.current.isQuestionComplete).toBe(true); // the first question is untouched
  });

  it("migrates a pre-multi-step localStorage blob (flat string/boolean per question)", ({
    expect,
  }) => {
    expect.assertions(2);
    window.localStorage.setItem(
      storageKey(drillSet.id),
      JSON.stringify({
        answers: { single: "ping 8.8.8.8" },
        referenceShown: { single: true },
        currentIndex: 0,
      }),
    );

    const { result } = renderHook(() => useTypingDrillSession(drillSet));

    expect(result.current.isQuestionComplete).toBe(true);
    expect(result.current.isDisplayStepCorrect).toBe(true);
  });
});
