import { useCallback, useEffect, useMemo, useState } from "react";

import { gradeVlsm } from "@/exercises/vlsm/grader";
import type { VlsmAnswer, VlsmExercise, VlsmUserAnswers } from "@/exercises/types";

function storageKey(exerciseId: string): string {
  return `netplus-pbq-practice:vlsm:${exerciseId}`;
}

function loadPersisted(exerciseId: string): VlsmUserAnswers | null {
  try {
    const raw = window.localStorage.getItem(storageKey(exerciseId));
    if (!raw) return null;
    return JSON.parse(raw) as VlsmUserAnswers;
  } catch {
    return null;
  }
}

function savePersisted(exerciseId: string, answers: VlsmUserAnswers): void {
  try {
    window.localStorage.setItem(storageKey(exerciseId), JSON.stringify(answers));
  } catch {
    // Storage unavailable — progress just won't persist.
  }
}

export function useVlsmSession(exercise: VlsmExercise) {
  const [answers, setAnswers] = useState<VlsmUserAnswers>(() => loadPersisted(exercise.id) ?? {});
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    savePersisted(exercise.id, answers);
  }, [exercise.id, answers]);

  const setField = useCallback((segmentId: string, field: keyof VlsmAnswer, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [segmentId]: { ...prev[segmentId], [field]: field === "prefix" ? Number(value) : value },
    }));
  }, []);

  const check = useCallback(() => setChecked(true), []);

  const reset = useCallback(() => {
    setAnswers({});
    setChecked(false);
  }, []);

  const result = useMemo(() => gradeVlsm(exercise, answers), [exercise, answers]);

  return { answers, setField, checked, check, reset, result };
}
