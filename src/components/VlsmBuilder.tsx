import clsx from "clsx";

import type { VlsmExercise } from "@/exercises/types";
import { useVlsmSession } from "@/state/useVlsmSession";

export interface VlsmBuilderProps {
  exercise: VlsmExercise;
}

const FIELDS: Array<{ key: "network" | "prefix" | "first" | "last" | "broadcast"; label: string }> =
  [
    { key: "network", label: "Network" },
    { key: "prefix", label: "Prefix (/n)" },
    { key: "first", label: "First host" },
    { key: "last", label: "Last host" },
    { key: "broadcast", label: "Broadcast" },
  ];

export function VlsmBuilder({ exercise }: VlsmBuilderProps) {
  const session = useVlsmSession(exercise);

  return (
    <section
      aria-label="VLSM exercise"
      className="flex h-full flex-col gap-4 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {exercise.title}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{exercise.description}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-500">
          Base network: {exercise.baseNetwork}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="py-1 pr-2">Segment</th>
              <th className="py-1 pr-2">Hosts needed</th>
              {FIELDS.map((f) => (
                <th key={f.key} className="py-1 pr-2">
                  {f.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {exercise.segments.map((segment) => {
              const check = session.result.checks.find((c) => c.segmentId === segment.id);
              const given = session.answers[segment.id] ?? {};
              return (
                <tr key={segment.id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-1 pr-2 font-medium text-slate-900 dark:text-slate-100">
                    {segment.label}
                  </td>
                  <td className="py-1 pr-2 text-slate-600 dark:text-slate-400">
                    {segment.hostsNeeded}
                  </td>
                  {FIELDS.map((f) => (
                    <td key={f.key} className="py-1 pr-2">
                      <input
                        type="text"
                        aria-label={`${segment.label} ${f.label}`}
                        value={given[f.key] ?? ""}
                        onChange={(e) => session.setField(segment.id, f.key, e.target.value)}
                        className={clsx(
                          "w-28 rounded border bg-white px-1.5 py-1 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100",
                          session.checked && check
                            ? check.pass
                              ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40"
                              : "border-red-500 bg-red-50 dark:bg-red-950/40"
                            : "border-slate-300 dark:border-slate-700",
                        )}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={session.check}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          Check my work
        </button>
        <button
          type="button"
          onClick={session.reset}
          className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Reset
        </button>
      </div>

      {session.checked ? (
        <ul className="space-y-1 text-sm">
          {session.result.checks.map((check) => (
            <li
              key={check.segmentId}
              className={clsx(
                "rounded p-2",
                check.pass
                  ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300",
              )}
            >
              <span className="font-medium">
                {check.pass ? "✓" : "✗"} {check.label}
              </span>
              {!check.pass ? <p className="mt-1 text-xs">{check.explanation}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
