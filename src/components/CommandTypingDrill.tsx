import clsx from "clsx";
import { useEffect, useState } from "react";

import { fetchLiveDnsAnswer } from "@/drills/typing/liveDns";
import type { TypingDrillSet } from "@/drills/typing/types";
import { useTypingDrillSession } from "@/state/useTypingDrillSession";

export interface CommandTypingDrillProps {
  drillSet: TypingDrillSet;
}

type LiveLookupStatus = "loading" | "done" | "error";
interface LiveLookupState {
  questionId: string;
  status: LiveLookupStatus;
  lines?: string[];
}

export function CommandTypingDrill({ drillSet }: CommandTypingDrillProps) {
  const session = useTypingDrillSession(drillSet);
  const { currentQuestion } = session;
  const [lookupState, setLookupState] = useState<LiveLookupState | null>(null);

  const shouldRunLiveLookup =
    session.isRevealed && session.isCurrentCorrect && currentQuestion?.liveDnsQuery !== undefined;
  // Stale once the question changes — treated as "not started yet" until the effect below updates it.
  const liveLookup: LiveLookupState | null =
    lookupState?.questionId === currentQuestion?.id ? lookupState : null;

  useEffect(() => {
    if (!shouldRunLiveLookup || !currentQuestion?.liveDnsQuery) return;
    let cancelled = false;
    const query = currentQuestion.liveDnsQuery;
    const questionId = currentQuestion.id;
    // Deferred via microtask so this effect never calls setState synchronously on its own turn.
    Promise.resolve()
      .then(() => {
        if (!cancelled) setLookupState({ questionId, status: "loading" });
        return fetchLiveDnsAnswer(query);
      })
      .then((lines) => {
        if (!cancelled) setLookupState({ questionId, status: "done", lines });
      })
      .catch(() => {
        if (!cancelled) setLookupState({ questionId, status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [currentQuestion?.id, currentQuestion?.liveDnsQuery, shouldRunLiveLookup]);

  if (!currentQuestion) return null;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !session.isRevealed) {
      e.preventDefault();
      session.submit();
    }
  }

  const outputLines =
    liveLookup?.status === "done"
      ? liveLookup.lines
      : liveLookup === null || liveLookup.status === "error"
        ? currentQuestion.sampleOutput
        : undefined;

  return (
    <section
      aria-label="Command typing drill"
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
        {session.score.correct}/{session.score.answered} answered
      </p>

      {currentQuestion.context ? (
        <pre className="whitespace-pre-wrap rounded bg-slate-50 p-2 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {currentQuestion.context}
        </pre>
      ) : null}
      <p className="text-base font-medium text-slate-900 dark:text-slate-100">
        {currentQuestion.prompt}
      </p>

      <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-slate-100">
        <div className="flex items-center gap-2">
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
        {session.isRevealed && session.isCurrentCorrect && liveLookup?.status === "loading" ? (
          <p className="mt-2 border-t border-slate-800 pt-2 text-xs text-slate-400">
            Looking up real DNS data…
          </p>
        ) : null}
        {session.isRevealed && session.isCurrentCorrect && outputLines ? (
          <pre className="mt-2 whitespace-pre-wrap border-t border-slate-800 pt-2 text-xs text-slate-300">
            {outputLines.join("\n")}
          </pre>
        ) : null}
      </div>
      {session.isRevealed && session.isCurrentCorrect && currentQuestion.liveDnsQuery ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {liveLookup?.status === "done"
            ? "Real, live DNS-over-HTTPS lookup — this is the one command here a browser can actually run for real."
            : liveLookup?.status === "error"
              ? "Live lookup failed (offline, or the request was blocked) — showing example output instead."
              : null}
        </p>
      ) : session.isRevealed && currentQuestion.sampleOutput ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {session.isCurrentCorrect
            ? "Example output — illustrative, not a live network result (a browser can't send real ICMP/raw-socket traffic)."
            : "No output shown — real IOS and OS tools don't run the command at all until it's typed correctly."}
        </p>
      ) : null}

      {!session.isRevealed ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={session.submit}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            Submit
          </button>
          {!session.isReferenceShown ? (
            <button
              type="button"
              onClick={session.showReference}
              className="rounded border border-amber-400 px-3 py-1.5 text-sm font-medium text-amber-700 transition-colors hover:bg-amber-50 dark:border-amber-600 dark:text-amber-400 dark:hover:bg-amber-950/40"
            >
              Need a reference?
            </button>
          ) : null}
        </div>
      ) : null}

      {!session.isRevealed && session.isReferenceShown ? (
        <p className="rounded bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {currentQuestion.explanation}
        </p>
      ) : null}

      {session.isRevealed ? (
        <p
          className={clsx(
            "rounded p-2 text-sm",
            session.isCurrentCorrect
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300",
          )}
        >
          <span className="font-semibold">
            {session.isCurrentCorrect
              ? "Correct. "
              : `Not quite — try "${currentQuestion.acceptedAnswers[0]}". `}
          </span>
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
          onClick={session.retryCurrent}
          className="ml-auto rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Retry this question
        </button>
      </div>
    </section>
  );
}
