import clsx from "clsx";
import { useEffect, useState } from "react";

import { isTypedAnswerCorrect } from "@/drills/typing/grading";
import { fetchLiveDnsAnswer } from "@/drills/typing/liveDns";
import type { TypingDrillSet } from "@/drills/typing/types";
import { useTypingDrillSession } from "@/state/useTypingDrillSession";

export interface CommandTypingDrillProps {
  drillSet: TypingDrillSet;
}

type LiveLookupStatus = "loading" | "done" | "error";
interface LiveLookupState {
  key: string;
  status: LiveLookupStatus;
  lines?: string[];
}

export function CommandTypingDrill({ drillSet }: CommandTypingDrillProps) {
  const session = useTypingDrillSession(drillSet);
  const { currentQuestion, activeStep, activeStepIndex } = session;
  const [lookupState, setLookupState] = useState<LiveLookupState | null>(null);

  const lookupKey = currentQuestion ? `${currentQuestion.id}:${activeStepIndex}` : undefined;
  const shouldRunLiveLookup =
    session.isActiveStepAnswered &&
    session.isActiveStepCorrect &&
    activeStep?.liveDnsQuery !== undefined;
  // Stale once the step changes — treated as "not started yet" until the effect below updates it.
  const liveLookup: LiveLookupState | null = lookupState?.key === lookupKey ? lookupState : null;

  useEffect(() => {
    if (!shouldRunLiveLookup || !activeStep?.liveDnsQuery || !lookupKey) return;
    let cancelled = false;
    const query = activeStep.liveDnsQuery;
    const key = lookupKey;
    // Deferred via microtask so this effect never calls setState synchronously on its own turn.
    Promise.resolve()
      .then(() => {
        if (!cancelled) setLookupState({ key, status: "loading" });
        return fetchLiveDnsAnswer(query);
      })
      .then((lines) => {
        if (!cancelled) setLookupState({ key, status: "done", lines });
      })
      .catch(() => {
        if (!cancelled) setLookupState({ key, status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [lookupKey, activeStep?.liveDnsQuery, shouldRunLiveLookup]);

  if (!currentQuestion || !activeStep) return null;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !session.isActiveStepAnswered) {
      e.preventDefault();
      session.submitStep();
    }
  }

  const outputLines =
    liveLookup?.status === "done"
      ? liveLookup.lines
      : liveLookup === null || liveLookup.status === "error"
        ? activeStep.sampleOutput
        : undefined;

  const isMultiStep = session.steps.length > 1;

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

      {isMultiStep ? (
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Step {activeStepIndex + 1} of {session.steps.length}
        </p>
      ) : null}

      {isMultiStep && activeStepIndex > 0
        ? session.steps.slice(0, activeStepIndex).map((step, i) => {
            const answer = session.stepAnswers[i] ?? "";
            const correct = isTypedAnswerCorrect(step, answer);
            return (
              <div
                key={i}
                className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-slate-100 opacity-70"
              >
                <p className="text-xs text-slate-400">{step.prompt}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="shrink-0 select-none text-emerald-400">$</span>
                  <span>{answer}</span>
                </div>
                <p className={clsx("mt-1 text-xs", correct ? "text-emerald-400" : "text-red-400")}>
                  {correct ? "✓ Correct" : `✗ Not quite — "${step.acceptedAnswers[0]}"`}
                </p>
              </div>
            );
          })
        : null}

      {isMultiStep ? (
        <p className="text-base font-medium text-slate-900 dark:text-slate-100">
          {activeStep.prompt}
        </p>
      ) : null}

      <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-slate-100">
        <div className="flex items-center gap-2">
          <span className="shrink-0 select-none text-emerald-400">$</span>
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={session.isActiveStepAnswered}
            value={
              session.isActiveStepAnswered
                ? (session.activeStepSubmittedAnswer ?? "")
                : session.draft
            }
            onChange={(e) => session.setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Type the command"
            className="flex-1 bg-transparent text-slate-100 outline-none disabled:opacity-70"
          />
        </div>
        {session.isActiveStepAnswered &&
        session.isActiveStepCorrect &&
        liveLookup?.status === "loading" ? (
          <p className="mt-2 border-t border-slate-800 pt-2 text-xs text-slate-400">
            Looking up real DNS data…
          </p>
        ) : null}
        {session.isActiveStepAnswered && session.isActiveStepCorrect && outputLines ? (
          <pre className="mt-2 whitespace-pre-wrap border-t border-slate-800 pt-2 text-xs text-slate-300">
            {outputLines.join("\n")}
          </pre>
        ) : null}
      </div>
      {session.isActiveStepAnswered && session.isActiveStepCorrect && activeStep.liveDnsQuery ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {liveLookup?.status === "done"
            ? "Real, live DNS-over-HTTPS lookup — this is the one command here a browser can actually run for real."
            : liveLookup?.status === "error"
              ? "Live lookup failed (offline, or the request was blocked) — showing example output instead."
              : null}
        </p>
      ) : session.isActiveStepAnswered && activeStep.sampleOutput ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {session.isActiveStepCorrect
            ? "Example output — illustrative, not a live network result (a browser can't send real ICMP/raw-socket traffic)."
            : "No output shown — real IOS and OS tools don't run the command at all until it's typed correctly."}
        </p>
      ) : null}

      {!session.isActiveStepAnswered ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={session.submitStep}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            Submit
          </button>
          {!session.isActiveStepReferenceShown ? (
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

      {!session.isActiveStepAnswered && session.isActiveStepReferenceShown ? (
        <p className="rounded bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {activeStep.explanation}
        </p>
      ) : null}

      {session.isActiveStepAnswered ? (
        <p
          className={clsx(
            "rounded p-2 text-sm",
            session.isActiveStepCorrect
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300",
          )}
        >
          <span className="font-semibold">
            {session.isActiveStepCorrect
              ? "Correct. "
              : `Not quite — try "${activeStep.acceptedAnswers[0]}". `}
          </span>
          {activeStep.explanation}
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
