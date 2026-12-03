import { useCallback, useEffect, useMemo, useState } from "react";

import { isTypedAnswerCorrect } from "@/drills/typing/grading";
import type { TypingDrillSet } from "@/drills/typing/types";

interface PersistedState {
  answers: Record<string, string>;
  revealed: Record<string, boolean>;
  /** Reference/explanation peeked at before submitting — doesn't count as an answer. */
  referenceShown: Record<string, boolean>;
  currentIndex: number;
}

function storageKey(drillSetId: string): string {
  return `netplus-pbq-practice:typing-drill:${drillSetId}`;
}

function loadPersisted(drillSetId: string): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(storageKey(drillSetId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    // Merge over defaults — a blob saved before `referenceShown` (or any future field)
    // existed would otherwise come back with that key missing entirely.
    return {
      answers: parsed.answers ?? {},
      revealed: parsed.revealed ?? {},
      referenceShown: parsed.referenceShown ?? {},
      currentIndex: parsed.currentIndex ?? 0,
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
  return { answers: {}, revealed: {}, referenceShown: {}, currentIndex: 0 };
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
  const isRevealed = currentQuestion ? (state.revealed[currentQuestion.id] ?? false) : false;
  const isReferenceShown = currentQuestion
    ? (state.referenceShown[currentQuestion.id] ?? false)
    : false;
  const submittedAnswer = currentQuestion ? state.answers[currentQuestion.id] : undefined;

  const submit = useCallback(() => {
    if (!currentQuestion) return;
    setState((prev) => ({
      ...prev,
      answers: { ...prev.answers, [currentQuestion.id]: draft },
      revealed: { ...prev.revealed, [currentQuestion.id]: true },
    }));
  }, [currentQuestion, draft]);

  const showReference = useCallback(() => {
    if (!currentQuestion) return;
    setState((prev) => ({
      ...prev,
      referenceShown: { ...prev.referenceShown, [currentQuestion.id]: true },
    }));
  }, [currentQuestion]);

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
    setState((prev) => {
      const answers = { ...prev.answers };
      const revealed = { ...prev.revealed };
      const referenceShown = { ...prev.referenceShown };
      delete answers[currentQuestion.id];
      delete revealed[currentQuestion.id];
      delete referenceShown[currentQuestion.id];
      return { ...prev, answers, revealed, referenceShown };
    });
    setDraft("");
  }, [currentQuestion]);

  const score = useMemo(() => {
    let correct = 0;
    let answered = 0;
    for (const q of drillSet.questions) {
      const answer = state.answers[q.id];
      if (answer === undefined) continue;
      answered++;
      if (isTypedAnswerCorrect(q, answer)) correct++;
    }
    return { correct, answered, total: drillSet.questions.length };
  }, [drillSet.questions, state.answers]);

  const isCurrentCorrect =
    currentQuestion && submittedAnswer !== undefined
      ? isTypedAnswerCorrect(currentQuestion, submittedAnswer)
      : false;

  return {
    currentIndex: state.currentIndex,
    currentQuestion,
    totalQuestions: drillSet.questions.length,
    draft,
    setDraft,
    submit,
    isRevealed,
    isReferenceShown,
    showReference,
    submittedAnswer,
    isCurrentCorrect,
    next,
    prev,
    retryCurrent,
    score,
  };
}
