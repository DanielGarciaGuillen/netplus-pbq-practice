import { useCallback, useEffect, useMemo, useState } from "react";

import { scoreDrill } from "@/drills/grading";
import type { DrillSet } from "@/drills/types";

interface PersistedDrillState {
  answers: Record<string, number>;
  currentIndex: number;
}

function storageKey(drillSetId: string): string {
  return `netplus-pbq-practice:drill:${drillSetId}`;
}

function loadPersisted(drillSetId: string): PersistedDrillState | null {
  try {
    const raw = window.localStorage.getItem(storageKey(drillSetId));
    if (!raw) return null;
    return JSON.parse(raw) as PersistedDrillState;
  } catch {
    return null;
  }
}

function savePersisted(drillSetId: string, state: PersistedDrillState): void {
  try {
    window.localStorage.setItem(storageKey(drillSetId), JSON.stringify(state));
  } catch {
    // Storage unavailable — progress just won't persist.
  }
}

function initialState(): PersistedDrillState {
  return { answers: {}, currentIndex: 0 };
}

export function useDrillSession(drillSet: DrillSet) {
  const [state, setState] = useState<PersistedDrillState>(
    () => loadPersisted(drillSet.id) ?? initialState(),
  );

  useEffect(() => {
    savePersisted(drillSet.id, state);
  }, [drillSet.id, state]);

  const currentQuestion = drillSet.questions[state.currentIndex];
  const currentAnswer = currentQuestion ? state.answers[currentQuestion.id] : undefined;

  const selectAnswer = useCallback(
    (index: number) => {
      if (!currentQuestion) return;
      setState((prev) => ({
        ...prev,
        answers: { ...prev.answers, [currentQuestion.id]: index },
      }));
    },
    [currentQuestion],
  );

  const goTo = useCallback(
    (index: number) => {
      setState((prev) => ({
        ...prev,
        currentIndex: Math.max(0, Math.min(index, drillSet.questions.length - 1)),
      }));
    },
    [drillSet.questions.length],
  );

  const next = useCallback(() => goTo(state.currentIndex + 1), [goTo, state.currentIndex]);
  const prev = useCallback(() => goTo(state.currentIndex - 1), [goTo, state.currentIndex]);

  const restart = useCallback(() => {
    setState(initialState());
  }, []);

  const score = useMemo(() => scoreDrill(drillSet, state.answers), [drillSet, state.answers]);
  const answeredCount = Object.keys(state.answers).length;
  const isComplete = answeredCount === drillSet.questions.length;

  return {
    currentIndex: state.currentIndex,
    currentQuestion,
    currentAnswer,
    totalQuestions: drillSet.questions.length,
    selectAnswer,
    next,
    prev,
    goTo,
    restart,
    score,
    answeredCount,
    isComplete,
  };
}
