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
// stale blob saved before multi-step questions existed would carry that old shape (a bare
// string/boolean instead of a one-element array). Normalizes both shapes the same way, just
// guarded by a different element type.
function normalizeLegacyPerStep<T>(
  raw: unknown,
  isElement: (v: unknown) => v is T,
): Record<string, T[]> {
  if (!raw || typeof raw !== "object") return {};
  const result: Record<string, T[]> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(value)) result[id] = value.filter(isElement);
    else if (isElement(value)) result[id] = [value];
  }
  return result;
}

const isString = (v: unknown): v is string => typeof v === "string";
const isBoolean = (v: unknown): v is boolean => typeof v === "boolean";
// Stable references so a missing entry doesn't create a new array on every render, which would
// otherwise defeat the `useMemo`/`useCallback`s keyed on `stepAnswers`/`stepReferenceShown`.
const EMPTY_STRING_ARRAY: readonly string[] = [];
const EMPTY_BOOLEAN_ARRAY: readonly boolean[] = [];

function loadPersisted(drillSetId: string): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(storageKey(drillSetId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      answers: normalizeLegacyPerStep(parsed.answers, isString),
      referenceShown: normalizeLegacyPerStep(parsed.referenceShown, isBoolean),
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
  // Which step's input/feedback is on screen. Decoupled from `stepAnswers.length` so that
  // submitting a step shows ITS OWN feedback (explanation, sample output) instead of jumping
  // straight to the next step's blank input — the step just answered stays displayed until the
  // learner explicitly continues.
  const [displayStepIndex, setDisplayStepIndex] = useState(0);
  // Resets the cursor above whenever the question changes — the "store last seen prop, compare
  // during render" pattern, since an effect would flash the stale step for one frame first.
  const [displayStepIndexQuestionId, setDisplayStepIndexQuestionId] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    savePersisted(drillSet.id, state);
  }, [drillSet.id, state]);

  const currentQuestion = drillSet.questions[state.currentIndex];
  const steps = useMemo(
    () => (currentQuestion ? getQuestionSteps(currentQuestion) : []),
    [currentQuestion],
  );
  const stepAnswers = currentQuestion
    ? (state.answers[currentQuestion.id] ?? EMPTY_STRING_ARRAY)
    : EMPTY_STRING_ARRAY;
  const stepReferenceShown = currentQuestion
    ? (state.referenceShown[currentQuestion.id] ?? EMPTY_BOOLEAN_ARRAY)
    : EMPTY_BOOLEAN_ARRAY;

  if (currentQuestion && currentQuestion.id !== displayStepIndexQuestionId) {
    setDisplayStepIndexQuestionId(currentQuestion.id);
    setDisplayStepIndex(Math.min(stepAnswers.length, Math.max(steps.length - 1, 0)));
  }

  const displayStep = steps[displayStepIndex];
  // Has a recorded submission, right or wrong — distinct from "locked" below, since a wrong
  // submission still shows feedback but must stay editable so the learner can just retype.
  const isDisplayStepAnswered = stepAnswers.length > displayStepIndex;
  const isQuestionComplete = currentQuestion ? stepAnswers.length >= steps.length : false;
  const displayStepSubmittedAnswer = isDisplayStepAnswered
    ? stepAnswers[displayStepIndex]
    : undefined;
  const isDisplayStepReferenceShown = stepReferenceShown[displayStepIndex] ?? false;

  // Per-step verdicts for the steps already answered — computed once here so the component
  // never has to re-import the grading module to render the completed-step history.
  const stepResults = useMemo(
    () =>
      steps.map((step, i) => {
        const answer = stepAnswers[i];
        return answer === undefined
          ? null
          : { answer, isCorrect: isTypedAnswerCorrect(step, answer) };
      }),
    [steps, stepAnswers],
  );
  const isDisplayStepCorrect = stepResults[displayStepIndex]?.isCorrect ?? false;
  // Only a CORRECT answer locks the input — a wrong one stays editable so retyping doesn't
  // require "Retry this question" just to fix one typo.
  const isDisplayStepLocked = isDisplayStepAnswered && isDisplayStepCorrect;
  const canContinueToNextStep = isDisplayStepLocked && displayStepIndex < steps.length - 1;

  const submitStep = useCallback(() => {
    if (!currentQuestion || isDisplayStepLocked) return;
    if (draft.trim().length === 0) return;
    const questionId = currentQuestion.id;
    const submittedDraft = draft;
    const stepIndex = displayStepIndex;
    setState((prevState) => {
      const existing = prevState.answers[questionId] ?? [];
      // Overwrite this step's slot rather than always appending — a retry after a wrong answer
      // corrects the same step in place instead of pushing a new one.
      const updated = [...existing];
      updated[stepIndex] = submittedDraft;
      return { ...prevState, answers: { ...prevState.answers, [questionId]: updated } };
    });
    setDraft("");
  }, [currentQuestion, draft, displayStepIndex, isDisplayStepLocked]);

  const continueToNextStep = useCallback(() => {
    setDisplayStepIndex((i) => Math.min(i + 1, steps.length - 1));
  }, [steps.length]);

  const showReference = useCallback(() => {
    if (!currentQuestion) return;
    const questionId = currentQuestion.id;
    const stepIndex = displayStepIndex;
    setState((prevState) => {
      const existing = prevState.referenceShown[questionId] ?? [];
      // Fill any gap with `false` so a hole never becomes `null` in storage (which would
      // otherwise get dropped — and every later flag shifted down a slot — on reload).
      const updated = [...existing];
      while (updated.length < stepIndex) updated.push(false);
      updated[stepIndex] = true;
      return {
        ...prevState,
        referenceShown: { ...prevState.referenceShown, [questionId]: updated },
      };
    });
  }, [currentQuestion, displayStepIndex]);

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
  const first = useCallback(() => goTo(0), [goTo]);
  const last = useCallback(
    () => goTo(drillSet.questions.length - 1),
    [goTo, drillSet.questions.length],
  );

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
    setDisplayStepIndex(0);
  }, [currentQuestion]);

  /** Clears every question's progress and returns to question 1 — a full restart. */
  const restartAll = useCallback(() => {
    setState(initialState());
    setDraft("");
    setDisplayStepIndex(0);
  }, []);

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
    stepResults,
    displayStepIndex,
    displayStep,
    isDisplayStepAnswered,
    isDisplayStepLocked,
    isQuestionComplete,
    displayStepSubmittedAnswer,
    isDisplayStepCorrect,
    isDisplayStepReferenceShown,
    canContinueToNextStep,
    submitStep,
    continueToNextStep,
    showReference,
    next,
    prev,
    first,
    last,
    retryCurrent,
    restartAll,
    score,
  };
}
