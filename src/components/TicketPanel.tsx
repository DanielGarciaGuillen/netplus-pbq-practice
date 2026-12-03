import type { Scenario } from "@/scenarios/types";

export interface TicketPanelProps {
  scenario: Scenario;
  hintsRevealed: number;
  onShowHint: () => void;
  facts: Record<string, string>;
  onSetFact: (factId: string, value: string) => void;
  onRunPhysicalAction: (
    device: string,
    interfaceName: string,
    effect: "clear-physical-fault" | "clear-port-security-cause",
  ) => void;
}

export function TicketPanel({
  scenario,
  hintsRevealed,
  onShowHint,
  facts,
  onSetFact,
  onRunPhysicalAction,
}: TicketPanelProps) {
  return (
    <section
      aria-label="Ticket"
      className="flex h-full flex-col gap-4 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {scenario.title}
        </h2>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{scenario.ticket}</p>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Checklist</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
          {scenario.checklist.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      {scenario.physicalActions && scenario.physicalActions.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Physical actions
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Real-world fixes a CLI command can't make by itself.
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {scenario.physicalActions.map((action) => (
              <li key={action.id}>
                <button
                  type="button"
                  onClick={() =>
                    onRunPhysicalAction(action.device, action.interface, action.effect)
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {action.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {scenario.editableFacts && scenario.editableFacts.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Record editor
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            This device has no CLI — edit its record directly.
          </p>
          <div className="mt-2 flex flex-col gap-2">
            {scenario.editableFacts.map((fact) => (
              <label key={fact.id} className="text-sm text-slate-700 dark:text-slate-300">
                {fact.label}
                <input
                  type="text"
                  value={facts[fact.id] ?? fact.initialValue}
                  onChange={(e) => onSetFact(fact.id, e.target.value)}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  aria-label={fact.label}
                />
              </label>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Hints</h3>
        <ul className="mt-2 space-y-1 text-sm text-slate-700 dark:text-slate-300">
          {scenario.hints.slice(0, hintsRevealed).map((hint, i) => (
            <li
              key={i}
              className="rounded bg-amber-50 p-2 dark:bg-amber-950/40 dark:text-amber-200"
            >
              {hint}
            </li>
          ))}
        </ul>
        {hintsRevealed < scenario.hints.length ? (
          <button
            type="button"
            onClick={onShowHint}
            className="mt-2 rounded border border-amber-400 px-3 py-1 text-sm font-medium text-amber-700 transition-colors hover:bg-amber-50 dark:border-amber-600 dark:text-amber-400 dark:hover:bg-amber-950/40"
          >
            Show hint ({hintsRevealed}/{scenario.hints.length})
          </button>
        ) : null}
      </div>
    </section>
  );
}
