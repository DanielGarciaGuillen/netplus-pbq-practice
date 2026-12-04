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
  key: string;
  status: LiveLookupStatus;
  lines?: string[];
}

export function CommandTypingDrill({ drillSet }: CommandTypingDrillProps) {
  const session = useTypingDrillSession(drillSet);
  const { currentQuestion, displayStep, displayStepIndex } = session;
  const [lookupState, setLookupState] = useState<LiveLookupState | null>(null);

  const lookupKey = currentQuestion ? `${currentQuestion.id}:${displayStepIndex}` : undefined;
  const shouldRunLiveLookup =
    session.isDisplayStepLocked && displayStep?.liveDnsQuery !== undefined;
  // Stale once the step changes — treated as "not started yet" until the effect below updates it.
  const liveLookup: LiveLookupState | null = lookupState?.key === lookupKey ? lookupState : null;

  useEffect(() => {
    if (!shouldRunLiveLookup || !displayStep?.liveDnsQuery || !lookupKey) return;
    let cancelled = false;
    const query = displayStep.liveDnsQuery;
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
  }, [lookupKey, displayStep?.liveDnsQuery, shouldRunLiveLookup]);

  if (!currentQuestion || !displayStep) return null;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !session.isDisplayStepLocked) {
      e.preventDefault();
      session.submitStep();
    }
  }

  const outputLines =
    liveLookup?.status === "done"
      ? liveLookup.lines
      : liveLookup === null || liveLookup.status === "error"
        ? displayStep.sampleOutput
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

      {/* For a single-step question, getQuestionSteps() copies the question's own prompt onto
          its one step, so skip the sub-prompt/step-counter entirely to avoid printing it twice. */}
      {isMultiStep ? (
        <p aria-live="polite" className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Step {displayStepIndex + 1} of {session.steps.length}
        </p>
      ) : null}

      {isMultiStep && displayStepIndex > 0 ? (
        <ol className="flex flex-col gap-2">
          {session.steps.slice(0, displayStepIndex).map((step, i) => {
            const result = session.stepResults[i];
            return (
              <li
                key={i}
                className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-slate-100"
              >
                <p className="text-xs text-slate-400">{step.prompt}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="shrink-0 select-none text-emerald-400">$</span>
                  <span>{result?.answer}</span>
                </div>
                <p
                  className={clsx(
                    "mt-1 text-xs",
                    result?.isCorrect ? "text-emerald-400" : "text-red-400",
                  )}
                >
                  {result?.isCorrect ? "✓ Correct" : `✗ Not quite — "${step.acceptedAnswers[0]}"`}
                </p>
                {/* Wrong steps keep their explanation visible even after you've moved past them —
                    that's the teaching moment a correct step doesn't need repeated here. */}
                {!result?.isCorrect ? (
                  <p className="mt-1 text-xs text-slate-400">{step.explanation}</p>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      {isMultiStep ? (
        <p className="text-base font-medium text-slate-900 dark:text-slate-100">
          {displayStep.prompt}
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
            disabled={session.isDisplayStepLocked}
            value={
              session.isDisplayStepLocked
                ? (session.displayStepSubmittedAnswer ?? "")
                : session.draft
            }
            onChange={(e) => session.setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Type the command"
            className="flex-1 bg-transparent text-slate-100 outline-none disabled:opacity-70"
          />
        </div>
        {session.isDisplayStepLocked && liveLookup?.status === "loading" ? (
          <p className="mt-2 border-t border-slate-800 pt-2 text-xs text-slate-400">
            Looking up real DNS data…
          </p>
        ) : null}
        {session.isDisplayStepLocked && outputLines ? (
          <pre className="mt-2 whitespace-pre-wrap border-t border-slate-800 pt-2 text-xs text-slate-300">
            {outputLines.join("\n")}
          </pre>
        ) : null}
        {session.isDisplayStepLocked && displayStep.outputExplanation ? (
          <p className="mt-2 border-t border-slate-800 pt-2 text-xs text-slate-400">
            {displayStep.outputExplanation}
          </p>
        ) : null}
      </div>
      {session.isDisplayStepLocked && displayStep.liveDnsQuery ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {liveLookup?.status === "done"
            ? "Real, live DNS-over-HTTPS lookup — this is the one command here a browser can actually run for real."
            : liveLookup?.status === "error"
              ? "Live lookup failed (offline, or the request was blocked) — showing example output instead."
              : null}
        </p>
      ) : session.isDisplayStepAnswered && displayStep.sampleOutput ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {session.isDisplayStepCorrect
            ? "Example output — illustrative, not a live network result (a browser can't send real ICMP/raw-socket traffic)."
            : "No output shown — real IOS and OS tools don't run the command at all until it's typed correctly."}
        </p>
      ) : null}

      {!session.isDisplayStepLocked ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={session.submitStep}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            Submit
          </button>
          {!session.isDisplayStepReferenceShown ? (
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

      {!session.isDisplayStepLocked && session.isDisplayStepReferenceShown ? (
        <p className="rounded bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {displayStep.explanation}
        </p>
      ) : null}

      {session.isDisplayStepAnswered ? (
        <p
          role="status"
          aria-live="polite"
          className={clsx(
            "rounded p-2 text-sm",
            session.isDisplayStepCorrect
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300",
          )}
        >
          <span className="font-semibold">
            {session.isDisplayStepCorrect
              ? "Correct. "
              : `Not quite — try "${displayStep.acceptedAnswers[0]}". `}
          </span>
          {/* Wrong answers always get the full explanation — that's the teaching moment. A
              correct answer only gets it too if the learner needed the reference to get there;
              otherwise they already know it, so don't clutter the screen restating it. */}
          {!session.isDisplayStepCorrect || session.isDisplayStepReferenceShown
            ? displayStep.explanation
            : null}
        </p>
      ) : null}

      {session.canContinueToNextStep ? (
        <button
          type="button"
          onClick={session.continueToNextStep}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          Continue to next step
        </button>
      ) : null}

      <div className="mt-auto flex items-center gap-2">
        <button
          type="button"
          onClick={session.first}
          disabled={session.currentIndex === 0}
          title="First question"
          aria-label="First question"
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
        >
          «
        </button>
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
          onClick={session.last}
          disabled={session.currentIndex >= session.totalQuestions - 1}
          title="Last question"
          aria-label="Last question"
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
        >
          »
        </button>
        <button
          type="button"
          onClick={session.retryCurrent}
          className="ml-auto rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Retry this question
        </button>
        <button
          type="button"
          onClick={session.restartAll}
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Restart
        </button>
      </div>
    </section>
  );
}
