import clsx from "clsx";

import type { TypingDrillSet } from "@/drills/typing/types";
import { useTypingDrillSession } from "@/state/useTypingDrillSession";

export interface CommandTypingDrillProps {
  drillSet: TypingDrillSet;
}

export function CommandTypingDrill({ drillSet }: CommandTypingDrillProps) {
  const session = useTypingDrillSession(drillSet);
  const { currentQuestion } = session;

  if (!currentQuestion) return null;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !session.isRevealed) {
      e.preventDefault();
      session.submit();
    }
  }

  return (
    <section
      aria-label="Command typing drill"
      className="flex h-full flex-col gap-4 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{drillSet.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{drillSet.description}</p>
      </div>

      <p className="text-sm font-medium text-slate-500">
        Question {session.currentIndex + 1} of {session.totalQuestions} · Score{" "}
        {session.score.correct}/{session.score.answered} answered
      </p>

      {currentQuestion.context ? (
        <pre className="whitespace-pre-wrap rounded bg-slate-50 p-2 font-mono text-xs text-slate-700">
          {currentQuestion.context}
        </pre>
      ) : null}
      <p className="text-base font-medium text-slate-900">{currentQuestion.prompt}</p>

      <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-slate-100">
        <span className="shrink-0 select-none text-emerald-400">$</span>
        <input
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={session.isRevealed}
          value={session.isRevealed ? (session.submittedAnswer ?? "") : session.draft}
          onChange={(e) => session.setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Type the command"
          className="flex-1 bg-transparent text-slate-100 outline-none disabled:opacity-70"
        />
      </div>

      {!session.isRevealed ? (
        <button
          type="button"
          onClick={session.submit}
          className="self-start rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Submit
        </button>
      ) : (
        <p
          className={clsx(
            "rounded p-2 text-sm",
            session.isCurrentCorrect ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800",
          )}
        >
          <span className="font-semibold">
            {session.isCurrentCorrect
              ? "Correct. "
              : `Not quite — try "${currentQuestion.acceptedAnswers[0]}". `}
          </span>
          {currentQuestion.explanation}
        </p>
      )}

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
    </section>
  );
}
