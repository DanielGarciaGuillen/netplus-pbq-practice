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
      className="flex h-full flex-col gap-4 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{drillSet.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{drillSet.description}</p>
      </div>

      <p className="text-sm font-medium text-slate-500">
        Question {session.currentIndex + 1} of {session.totalQuestions} · Score{" "}
        {session.score.correct}/{session.answeredCount} answered
      </p>

      <fieldset className="flex flex-col gap-3">
        {currentQuestion.context ? (
          <pre className="whitespace-pre-wrap rounded bg-slate-50 p-2 font-mono text-xs text-slate-700">
            {currentQuestion.context}
          </pre>
        ) : null}
        <legend className="text-base font-medium text-slate-900">{currentQuestion.prompt}</legend>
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
                  "rounded border px-3 py-2 text-left text-sm",
                  !revealed && "border-slate-300 hover:bg-slate-50",
                  isAnswerKey && "border-emerald-500 bg-emerald-50 text-emerald-800",
                  isSelected && !isAnswerKey && "border-red-500 bg-red-50 text-red-800",
                  revealed && !isSelected && !isAnswerKey && "border-slate-200 text-slate-500",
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
            isCorrect ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800",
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
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={session.next}
          disabled={session.currentIndex >= session.totalQuestions - 1}
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-40"
        >
          Next
        </button>
        <button
          type="button"
          onClick={session.restart}
          className="ml-auto rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Restart
        </button>
      </div>

      {session.isComplete ? (
        <p className="rounded bg-blue-50 p-2 text-sm font-semibold text-blue-800">
          Finished: {session.score.correct}/{session.score.total} correct.
        </p>
      ) : null}
    </section>
  );
}
