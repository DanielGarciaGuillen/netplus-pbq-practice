import clsx from "clsx";

import { CommandTypingDrill } from "@/components/CommandTypingDrill";
import { DrillRunner } from "@/components/DrillRunner";
import { GraderPanel } from "@/components/GraderPanel";
import { Terminal } from "@/components/Terminal";
import { TicketPanel } from "@/components/TicketPanel";
import { Topology } from "@/components/Topology";
import { VlsmBuilder } from "@/components/VlsmBuilder";
import { drillSets } from "@/drills";
import { commandTypingPracticeDrill } from "@/drills/typing/commandTypingPractice";
import { vlsmExercise } from "@/exercises/vlsm/exercise";
import type { ScenarioEntry } from "@/scenarios";
import { scenarios } from "@/scenarios";
import type { AppMode } from "@/state/useAppRoute";
import { useAppRoute } from "@/state/useAppRoute";
import { useDarkMode } from "@/state/useDarkMode";
import { useScenarioSession } from "@/state/useScenarioSession";

const PANEL =
  "rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";
const TAB_ACTIVE_NEUTRAL = "bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900";
const TAB_INACTIVE =
  "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700";

/**
 * Keyed by scenario.id in App so switching scenarios remounts this component,
 * giving useScenarioSession (and GraderPanel's "checked" state) a fresh start
 * instead of carrying over a previous scenario's devices and transcript.
 */
function ScenarioView({ scenario, grade }: ScenarioEntry) {
  const session = useScenarioSession(scenario, grade);

  return (
    <>
      {session.deviceNames.length > 1 ? (
        <nav className="ml-auto flex gap-2" aria-label="Device selection">
          {session.deviceNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => session.setActiveDeviceName(name)}
              className={clsx(
                "rounded px-3 py-1 text-sm font-medium transition-colors",
                name === session.activeDeviceName ? TAB_ACTIVE_NEUTRAL : TAB_INACTIVE,
              )}
            >
              {name}
            </button>
          ))}
        </nav>
      ) : null}

      <div className="grid flex-1 grid-cols-1 gap-3 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
        <TicketPanel
          scenario={scenario}
          hintsRevealed={session.hintsRevealed}
          onShowHint={session.revealNextHint}
          facts={session.facts}
          onSetFact={session.setFact}
          onRunPhysicalAction={session.runPhysicalAction}
        />

        <div className="flex min-h-[320px] flex-col gap-3">
          <div className="flex-1">
            <Terminal
              device={session.activeDevice}
              transcript={session.activeTranscript}
              onRun={session.runCommand}
            />
          </div>
          <GraderPanel
            result={session.result}
            examMode={session.examMode}
            onToggleExamMode={session.toggleExamMode}
            submitted={session.submitted}
            onSubmit={session.submit}
            onReset={session.reset}
          />
        </div>

        <div className={clsx("min-h-[220px] p-3", PANEL)}>
          <Topology topology={scenario.topology} />
        </div>
      </div>
    </>
  );
}

function ModeTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "rounded px-3 py-1 text-sm font-medium transition-colors",
        active ? "bg-blue-600 text-white" : TAB_INACTIVE,
      )}
    >
      {children}
    </button>
  );
}

function DarkModeToggle({ isDark, onToggle }: { isDark: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="ml-auto rounded-full border border-slate-300 p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      {isDark ? (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
          <path d="M12 4a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V5a1 1 0 0 1 1-1Zm0 14a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0v-1a1 1 0 0 1 1-1ZM4 11a1 1 0 0 1 1 1 1 1 0 0 1-1 1H3a1 1 0 1 1 0-2Zm17 0a1 1 0 0 1 1 1 1 1 0 0 1-1 1h-1a1 1 0 1 1 0-2ZM5.64 5.64a1 1 0 0 1 1.41 0l.71.7a1 1 0 0 1-1.42 1.42l-.7-.71a1 1 0 0 1 0-1.41Zm11.6 11.6a1 1 0 0 1 1.42 0l.7.71a1 1 0 0 1-1.41 1.41l-.71-.7a1 1 0 0 1 0-1.42Zm0-11.6a1 1 0 0 1 1.41 0 1 1 0 0 1 0 1.41l-.7.71a1 1 0 1 1-1.42-1.42Zm-11.6 11.6a1 1 0 0 1 1.41 0 1 1 0 0 1 0 1.42l-.71.7a1 1 0 0 1-1.41-1.41ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
          <path d="M20.742 13.045a8.088 8.088 0 0 1-2.077.273c-4.034 0-7.3-3.252-7.3-7.265 0-1.199.294-2.33.812-3.33a.75.75 0 0 0-.86-1.05 9.06 9.06 0 1 0 10.712 11.542.75.75 0 0 0-.9-.97.75.75 0 0 0-.387.105 7.98 7.98 0 0 1-.373.191.75.75 0 0 0 .373-.496Z" />
        </svg>
      )}
    </button>
  );
}

export function App() {
  const { route, navigate } = useAppRoute({
    mode: "scenarios",
    scenarioId: scenarios[0].scenario.id,
    drillSetId: drillSets[0].id,
  });
  const mode: AppMode = route.mode;
  const { isDark, toggle: toggleDark } = useDarkMode();
  const entry = scenarios.find((e) => e.scenario.id === route.scenarioId) ?? scenarios[0];
  const drillSet = drillSets.find((d) => d.id === route.drillSetId) ?? drillSets[0];

  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          netplus-pbq-practice
        </h1>
        <nav className="ml-4 flex gap-2" aria-label="Practice mode">
          <ModeTab active={mode === "scenarios"} onClick={() => navigate({ mode: "scenarios" })}>
            PBQ scenarios
          </ModeTab>
          <ModeTab active={mode === "drills"} onClick={() => navigate({ mode: "drills" })}>
            Command drills
          </ModeTab>
          <ModeTab active={mode === "typing"} onClick={() => navigate({ mode: "typing" })}>
            Command line drill
          </ModeTab>
          <ModeTab active={mode === "exercises"} onClick={() => navigate({ mode: "exercises" })}>
            Exercises
          </ModeTab>
        </nav>
        {mode === "scenarios" ? (
          <nav className="flex flex-wrap gap-2" aria-label="Scenario selection">
            {scenarios.map(({ scenario: s }) => (
              <button
                key={s.id}
                type="button"
                onClick={() => navigate({ scenarioId: s.id })}
                className={clsx(
                  "rounded px-3 py-1 text-sm font-medium transition-colors",
                  s.id === entry.scenario.id ? TAB_ACTIVE_NEUTRAL : TAB_INACTIVE,
                )}
              >
                {s.title.split(" — ")[0]}
              </button>
            ))}
          </nav>
        ) : null}
        {mode === "drills" ? (
          <nav className="flex flex-wrap gap-2" aria-label="Drill set selection">
            {drillSets.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => navigate({ drillSetId: d.id })}
                className={clsx(
                  "rounded px-3 py-1 text-sm font-medium transition-colors",
                  d.id === drillSet.id ? TAB_ACTIVE_NEUTRAL : TAB_INACTIVE,
                )}
              >
                {d.title}
              </button>
            ))}
          </nav>
        ) : null}
        <DarkModeToggle isDark={isDark} onToggle={toggleDark} />
      </header>

      {mode === "scenarios" ? (
        <ScenarioView key={entry.scenario.id} scenario={entry.scenario} grade={entry.grade} />
      ) : null}

      {mode === "drills" ? (
        <div className="grid flex-1 grid-cols-1 gap-3 p-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <DrillRunner key={drillSet.id} drillSet={drillSet} />
          <div className={clsx("p-4 text-sm text-slate-600 dark:text-slate-400", PANEL)}>
            <p>
              These drills are multiple-choice recall — not the simulated CLI. Try "Command line
              drill" to type the actual commands instead, or "PBQ scenarios" to practice the Cisco
              IOS terminal itself.
            </p>
          </div>
        </div>
      ) : null}

      {mode === "typing" ? (
        <div className="grid flex-1 grid-cols-1 gap-3 p-3">
          <CommandTypingDrill drillSet={commandTypingPracticeDrill} />
        </div>
      ) : null}

      {mode === "exercises" ? (
        <div className="grid flex-1 grid-cols-1 gap-3 p-3">
          <VlsmBuilder exercise={vlsmExercise} />
        </div>
      ) : null}
    </main>
  );
}
