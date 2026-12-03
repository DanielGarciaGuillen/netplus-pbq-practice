import { useCallback, useEffect, useMemo, useState } from "react";

import { isTypedAnswerCorrect } from "@/drills/typing/grading";
import { getQuestionSteps } from "@/drills/typing/types";
import type { TypingDrillSet } from "@/drills/typing/types";

interface PersistedState {
  /** Per-question: the submitted answer for each step, in order (length < steps.length mid-sequence). */
  answers: Record<string, string[]>;
  /** Per-question: whether "Need a reference?" was used before submitting each step, by index. */
  referenceShown: Record<string, boolean[]>;
  currentIndex: number;
}

function storageKey(drillSetId: string): string {
  return `netplus-pbq-practice:typing-drill:${drillSetId}`;
}

// A question previously had one flat answer/reference flag, not an array keyed by step — a
// stale blob saved before multi-step questions existed would carry that old shape.
function normalizeAnswers(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object") return {};
  const result: Record<string, string[]> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(value)) result[id] = value.filter((v): v is string => typeof v === "string");
    else if (typeof value === "string") result[id] = [value];
  }
  return result;
}

function normalizeReferenceShown(raw: unknown): Record<string, boolean[]> {
  if (!raw || typeof raw !== "object") return {};
  const result: Record<string, boolean[]> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(value))
      result[id] = value.filter((v): v is boolean => typeof v === "boolean");
    else if (typeof value === "boolean") result[id] = [value];
  }
  return result;
}

function loadPersisted(drillSetId: string): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(storageKey(drillSetId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      answers: normalizeAnswers(parsed.answers),
      referenceShown: normalizeReferenceShown(parsed.referenceShown),
      currentIndex: typeof parsed.currentIndex === "number" ? parsed.currentIndex : 0,
    };
  } catch {
    return null;
  }
}

function savePersisted(drillSetId: string, state: PersistedState): void {
  try {
    window.localStorage.setItem(storageKey(drillSetId), JSON.stringify(state));
  } catch {
    // Storage unavailable — progress just won't persist.
  }
}

function initialState(): PersistedState {
  return { answers: {}, referenceShown: {}, currentIndex: 0 };
}

export function useTypingDrillSession(drillSet: TypingDrillSet) {
  const [state, setState] = useState<PersistedState>(
    () => loadPersisted(drillSet.id) ?? initialState(),
  );
  const [draft, setDraft] = useState("");

  useEffect(() => {
    savePersisted(drillSet.id, state);
  }, [drillSet.id, state]);

  const currentQuestion = drillSet.questions[state.currentIndex];
  const steps = useMemo(
    () => (currentQuestion ? getQuestionSteps(currentQuestion) : []),
    [currentQuestion],
  );
  const stepAnswers = currentQuestion ? (state.answers[currentQuestion.id] ?? []) : [];
  const stepReferenceShown = currentQuestion
    ? (state.referenceShown[currentQuestion.id] ?? [])
    : [];

  // Submits push onto `stepAnswers` in order, so indices below this are always answered already;
  // this is both "which step is next" (mid-sequence) and "the last step" (once complete).
  const activeStepIndex = Math.min(stepAnswers.length, Math.max(steps.length - 1, 0));
  const activeStep = steps[activeStepIndex];
  const isActiveStepAnswered = stepAnswers.length > activeStepIndex;
  const isQuestionComplete = currentQuestion ? stepAnswers.length >= steps.length : false;
  const activeStepSubmittedAnswer = isActiveStepAnswered ? stepAnswers[activeStepIndex] : undefined;
  const isActiveStepReferenceShown = stepReferenceShown[activeStepIndex] ?? false;
  const isActiveStepCorrect =
    activeStep && activeStepSubmittedAnswer !== undefined
      ? isTypedAnswerCorrect(activeStep, activeStepSubmittedAnswer)
      : false;
  const isQuestionCorrect =
    currentQuestion && isQuestionComplete
      ? steps.every((step, i) => isTypedAnswerCorrect(step, stepAnswers[i] ?? ""))
      : false;

  const submitStep = useCallback(() => {
    if (!currentQuestion || isQuestionComplete) return;
    const questionId = currentQuestion.id;
    const submittedDraft = draft;
    setState((prevState) => {
      const existing = prevState.answers[questionId] ?? [];
      return {
        ...prevState,
        answers: { ...prevState.answers, [questionId]: [...existing, submittedDraft] },
      };
    });
    setDraft("");
  }, [currentQuestion, draft, isQuestionComplete]);

  const showReference = useCallback(() => {
    if (!currentQuestion) return;
    const questionId = currentQuestion.id;
    const stepIndex = activeStepIndex;
    setState((prevState) => {
      const existing = prevState.referenceShown[questionId] ?? [];
      const updated = [...existing];
      updated[stepIndex] = true;
      return {
        ...prevState,
        referenceShown: { ...prevState.referenceShown, [questionId]: updated },
      };
    });
  }, [currentQuestion, activeStepIndex]);

  const goTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, drillSet.questions.length - 1));
      setState((prev) => ({ ...prev, currentIndex: clamped }));
      setDraft("");
    },
    [drillSet.questions.length],
  );

  const next = useCallback(() => goTo(state.currentIndex + 1), [goTo, state.currentIndex]);
  const prev = useCallback(() => goTo(state.currentIndex - 1), [goTo, state.currentIndex]);

  const retryCurrent = useCallback(() => {
    if (!currentQuestion) return;
    const questionId = currentQuestion.id;
    setState((prevState) => {
      const answers = { ...prevState.answers };
      const referenceShown = { ...prevState.referenceShown };
      delete answers[questionId];
      delete referenceShown[questionId];
      return { ...prevState, answers, referenceShown };
    });
    setDraft("");
  }, [currentQuestion]);

  const score = useMemo(() => {
    let correct = 0;
    let answered = 0;
    for (const q of drillSet.questions) {
      const qSteps = getQuestionSteps(q);
      const qAnswers = state.answers[q.id] ?? [];
      if (qAnswers.length < qSteps.length) continue;
      answered++;
      if (qSteps.every((step, i) => isTypedAnswerCorrect(step, qAnswers[i] ?? ""))) correct++;
    }
    return { correct, answered, total: drillSet.questions.length };
  }, [drillSet.questions, state.answers]);

  return {
    currentIndex: state.currentIndex,
    currentQuestion,
    totalQuestions: drillSet.questions.length,
    draft,
    setDraft,
    steps,
    stepAnswers,
    activeStepIndex,
    activeStep,
    isActiveStepAnswered,
    isQuestionComplete,
    activeStepSubmittedAnswer,
    isActiveStepCorrect,
    isActiveStepReferenceShown,
    isQuestionCorrect,
    submitStep,
    showReference,
    next,
    prev,
    retryCurrent,
    score,
  };
}
