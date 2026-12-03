import clsx from "clsx";

import type { DrillSet } from "@/drills/types";
import { useDrillSession } from "@/state/useDrillSession";

export interface DrillRunnerProps {
  drillSet: DrillSet;
}

export function DrillRunner({ drillSet }: DrillRunnerProps) {
  const session = useDrillSession(drillSet);
  const { currentQuestion } = session;

  if (!currentQuestion) return null;

  const revealed = session.currentAnswer !== undefined;
  const isCorrect = revealed && session.currentAnswer === currentQuestion.correctIndex;

  return (
    <section
      aria-label="Command drill"
      className="flex h-full flex-col gap-4 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {drillSet.title}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{drillSet.description}</p>
      </div>

      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
        Question {session.currentIndex + 1} of {session.totalQuestions} · Score{" "}
        {session.score.correct}/{session.answeredCount} answered
      </p>

      <fieldset className="flex flex-col gap-3">
        {currentQuestion.context ? (
          <pre className="whitespace-pre-wrap rounded bg-slate-50 p-2 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {currentQuestion.context}
          </pre>
        ) : null}
        <legend className="text-base font-medium text-slate-900 dark:text-slate-100">
          {currentQuestion.prompt}
        </legend>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Answer options">
          {currentQuestion.options.map((option, i) => {
            const isSelected = session.currentAnswer === i;
            const isAnswerKey = revealed && i === currentQuestion.correctIndex;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={revealed}
                onClick={() => session.selectAnswer(i)}
                className={clsx(
                  "rounded border px-3 py-2 text-left text-sm transition-colors",
                  !revealed &&
                    "border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800",
                  isAnswerKey &&
                    "border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300",
                  isSelected &&
                    !isAnswerKey &&
                    "border-red-500 bg-red-50 text-red-800 dark:border-red-600 dark:bg-red-950/40 dark:text-red-300",
                  revealed &&
                    !isSelected &&
                    !isAnswerKey &&
                    "border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-500",
                )}
              >
                {option}
              </button>
            );
          })}
        </div>
      </fieldset>

      {revealed ? (
        <p
          className={clsx(
            "rounded p-2 text-sm",
            isCorrect
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300",
          )}
        >
          <span className="font-semibold">{isCorrect ? "Correct. " : "Not quite. "}</span>
          {currentQuestion.explanation}
        </p>
      ) : null}

      <div className="mt-auto flex items-center gap-2">
        <button
          type="button"
          onClick={session.prev}
          disabled={session.currentIndex === 0}
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={session.next}
          disabled={session.currentIndex >= session.totalQuestions - 1}
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
        >
          Next
        </button>
        <button
          type="button"
          onClick={session.restart}
          className="ml-auto rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Restart
        </button>
      </div>

      {session.isComplete ? (
        <p className="rounded bg-blue-50 p-2 text-sm font-semibold text-blue-800 dark:bg-blue-950/40 dark:text-blue-300">
          Finished: {session.score.correct}/{session.score.total} correct.
        </p>
      ) : null}
    </section>
  );
}
