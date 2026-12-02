import type { Scenario } from "@/scenarios/types";

export interface TicketPanelProps {
  scenario: Scenario;
  hintsRevealed: number;
  onShowHint: () => void;
}

export function TicketPanel({ scenario, hintsRevealed, onShowHint }: TicketPanelProps) {
  return (
    <section
      aria-label="Ticket"
      className="flex h-full flex-col gap-4 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{scenario.title}</h2>
        <p className="mt-2 text-sm text-slate-700">{scenario.ticket}</p>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Checklist</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {scenario.checklist.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900">Hints</h3>
        <ul className="mt-2 space-y-1 text-sm text-slate-700">
          {scenario.hints.slice(0, hintsRevealed).map((hint, i) => (
            <li key={i} className="rounded bg-amber-50 p-2">
              {hint}
            </li>
          ))}
        </ul>
        {hintsRevealed < scenario.hints.length ? (
          <button
            type="button"
            onClick={onShowHint}
            className="mt-2 rounded border border-amber-400 px-3 py-1 text-sm font-medium text-amber-700 hover:bg-amber-50"
          >
            Show hint ({hintsRevealed}/{scenario.hints.length})
          </button>
        ) : null}
      </div>
    </section>
  );
}
