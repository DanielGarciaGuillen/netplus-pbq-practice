import clsx from "clsx";
import { useState } from "react";

import type { GraderResult } from "@/scenarios/types";

export interface GraderPanelProps {
  result: GraderResult;
  examMode: boolean;
  onToggleExamMode: () => void;
  submitted: boolean;
  onSubmit: () => void;
  onReset: () => void;
}

export function GraderPanel({
  result,
  examMode,
  onToggleExamMode,
  submitted,
  onSubmit,
  onReset,
}: GraderPanelProps) {
  const [checked, setChecked] = useState(false);

  const showDetails = checked && !examMode;
  const showExamVerdict = examMode && submitted;

  return (
    <section
      aria-label="Grading"
      className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setChecked(true)}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Check my work
        </button>
        {examMode ? (
          <button
            type="button"
            onClick={onSubmit}
            className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Submit
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => {
            setChecked(false);
            onReset();
          }}
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Reset
        </button>
        <label className="ml-auto flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={examMode} onChange={onToggleExamMode} />
          Exam mode
        </label>
      </div>

      {showExamVerdict ? (
        <p
          className={clsx(
            "rounded p-2 text-sm font-semibold",
            result.passed ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
          )}
        >
          {result.passed ? "Pass" : "Fail"}
        </p>
      ) : null}

      {showDetails ? (
        <ul className="space-y-1 text-sm">
          {result.checks.map((check) => (
            <li
              key={check.id}
              className={clsx(
                "rounded p-2",
                check.pass ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800",
              )}
            >
              <span className="font-medium">
                {check.pass ? "✓" : "✗"} {check.description}
              </span>
              {!check.pass ? <p className="mt-1 text-xs">{check.explanation}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}

      {checked && examMode && !submitted ? (
        <p className="text-sm text-slate-500">
          Exam mode hides explanations until you Submit — like the real test.
        </p>
      ) : null}
    </section>
  );
}
