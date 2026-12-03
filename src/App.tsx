import clsx from "clsx";
import { useState } from "react";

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
import { useScenarioSession } from "@/state/useScenarioSession";

type AppMode = "scenarios" | "drills" | "typing" | "exercises";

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
                "rounded px-3 py-1 text-sm font-medium",
                name === session.activeDeviceName
                  ? "bg-slate-800 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200",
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

        <div className="min-h-[220px] rounded-lg border border-slate-200 bg-white p-3">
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
        "rounded px-3 py-1 text-sm font-medium",
        active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200",
      )}
    >
      {children}
    </button>
  );
}

export function App() {
  const [mode, setMode] = useState<AppMode>("scenarios");
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [drillIndex, setDrillIndex] = useState(0);
  const entry = scenarios[scenarioIndex];
  const drillSet = drillSets[drillIndex];

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white p-3">
        <h1 className="text-lg font-semibold text-slate-900">netplus-pbq-practice</h1>
        <nav className="ml-4 flex gap-2" aria-label="Practice mode">
          <ModeTab active={mode === "scenarios"} onClick={() => setMode("scenarios")}>
            PBQ scenarios
          </ModeTab>
          <ModeTab active={mode === "drills"} onClick={() => setMode("drills")}>
            Command drills
          </ModeTab>
          <ModeTab active={mode === "typing"} onClick={() => setMode("typing")}>
            Command line drill
          </ModeTab>
          <ModeTab active={mode === "exercises"} onClick={() => setMode("exercises")}>
            Exercises
          </ModeTab>
        </nav>
        {mode === "scenarios" ? (
          <nav className="flex flex-wrap gap-2" aria-label="Scenario selection">
            {scenarios.map(({ scenario: s }, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setScenarioIndex(i)}
                className={clsx(
                  "rounded px-3 py-1 text-sm font-medium",
                  i === scenarioIndex
                    ? "bg-slate-800 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200",
                )}
              >
                {s.title.split(" — ")[0]}
              </button>
            ))}
          </nav>
        ) : null}
        {mode === "drills" ? (
          <nav className="flex flex-wrap gap-2" aria-label="Drill set selection">
            {drillSets.map((d, i) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDrillIndex(i)}
                className={clsx(
                  "rounded px-3 py-1 text-sm font-medium",
                  i === drillIndex
                    ? "bg-slate-800 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200",
                )}
              >
                {d.title}
              </button>
            ))}
          </nav>
        ) : null}
      </header>

      {mode === "scenarios" ? (
        <ScenarioView key={entry.scenario.id} scenario={entry.scenario} grade={entry.grade} />
      ) : null}

      {mode === "drills" ? (
        <div className="grid flex-1 grid-cols-1 gap-3 p-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <DrillRunner key={drillSet.id} drillSet={drillSet} />
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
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
