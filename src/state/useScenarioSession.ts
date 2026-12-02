import { useCallback, useEffect, useMemo, useState } from "react";

import { applyCommand, applyPhysicalAction, createDevice } from "@/engine/device";
import { prompt } from "@/engine/modes";
import type { DeviceState } from "@/engine/types";
import type { GradeFn, Scenario } from "@/scenarios/types";

export interface TranscriptLine {
  kind: "input" | "output" | "error";
  text: string;
}

interface PersistedSession {
  devices: Record<string, DeviceState>;
  transcripts: Record<string, TranscriptLine[]>;
  activeDevice: string;
  examMode: boolean;
  hintsRevealed: number;
  submitted: boolean;
  facts: Record<string, string>;
}

function storageKey(scenarioId: string): string {
  return `netplus-pbq-practice:${scenarioId}`;
}

function loadPersisted(scenarioId: string): PersistedSession | null {
  try {
    const raw = window.localStorage.getItem(storageKey(scenarioId));
    if (!raw) return null;
    return JSON.parse(raw) as PersistedSession;
  } catch {
    return null;
  }
}

function savePersisted(scenarioId: string, session: PersistedSession): void {
  try {
    window.localStorage.setItem(storageKey(scenarioId), JSON.stringify(session));
  } catch {
    // Storage unavailable (private browsing, quota, etc.) — progress just won't persist.
  }
}

function initialSession(scenario: Scenario): PersistedSession {
  const deviceNames = Object.keys(scenario.devices);
  return {
    devices: Object.fromEntries(
      deviceNames.map((name) => [name, createDevice(scenario.devices[name])]),
    ),
    transcripts: Object.fromEntries(deviceNames.map((name) => [name, []])),
    activeDevice: deviceNames[0],
    examMode: false,
    hintsRevealed: 0,
    submitted: false,
    facts: Object.fromEntries(
      (scenario.editableFacts ?? []).map((fact) => [fact.id, fact.initialValue]),
    ),
  };
}

export function useScenarioSession(scenario: Scenario, grade: GradeFn) {
  const [session, setSession] = useState<PersistedSession>(
    () => loadPersisted(scenario.id) ?? initialSession(scenario),
  );

  useEffect(() => {
    savePersisted(scenario.id, session);
  }, [scenario.id, session]);

  const activeDevice = session.devices[session.activeDevice];
  const activeTranscript = session.transcripts[session.activeDevice] ?? [];

  const setActiveDeviceName = useCallback((name: string) => {
    setSession((prev) => ({ ...prev, activeDevice: name }));
  }, []);

  const runCommand = useCallback((line: string) => {
    setSession((prev) => {
      const deviceName = prev.activeDevice;
      const device = prev.devices[deviceName];
      const promptText = prompt(device);
      const { device: nextDevice, output } = applyCommand(device, line);
      const newLines: TranscriptLine[] = [
        { kind: "input", text: `${promptText} ${line}` },
        ...output.flatMap((o) =>
          o.caretOffset === undefined
            ? [{ kind: o.kind, text: o.text }]
            : [
                {
                  kind: "error" as const,
                  text: " ".repeat(promptText.length + 1 + o.caretOffset) + "^",
                },
                { kind: o.kind, text: o.text },
              ],
        ),
      ];
      return {
        ...prev,
        devices: { ...prev.devices, [deviceName]: nextDevice },
        transcripts: {
          ...prev.transcripts,
          [deviceName]: [...(prev.transcripts[deviceName] ?? []), ...newLines],
        },
      };
    });
  }, []);

  const runPhysicalAction = useCallback(
    (
      deviceName: string,
      interfaceName: string,
      effect: "clear-physical-fault" | "clear-port-security-cause",
    ) => {
      setSession((prev) => {
        const device = prev.devices[deviceName];
        if (!device) return prev;
        return {
          ...prev,
          devices: {
            ...prev.devices,
            [deviceName]: applyPhysicalAction(device, interfaceName, effect),
          },
        };
      });
    },
    [],
  );

  const setFact = useCallback((factId: string, value: string) => {
    setSession((prev) => ({ ...prev, facts: { ...prev.facts, [factId]: value } }));
  }, []);

  const toggleExamMode = useCallback(() => {
    setSession((prev) => ({ ...prev, examMode: !prev.examMode }));
  }, []);

  const revealNextHint = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      hintsRevealed: Math.min(prev.hintsRevealed + 1, scenario.hints.length),
    }));
  }, [scenario.hints.length]);

  const submit = useCallback(() => {
    setSession((prev) => ({ ...prev, submitted: true }));
  }, []);

  const reset = useCallback(() => {
    setSession(initialSession(scenario));
  }, [scenario]);

  const result = useMemo(
    () => grade(session.devices, session.facts),
    [grade, session.devices, session.facts],
  );

  return {
    deviceNames: Object.keys(session.devices),
    activeDeviceName: session.activeDevice,
    activeDevice,
    activeTranscript,
    setActiveDeviceName,
    runCommand,
    runPhysicalAction,
    facts: session.facts,
    setFact,
    examMode: session.examMode,
    toggleExamMode,
    hintsRevealed: session.hintsRevealed,
    revealNextHint,
    submitted: session.submitted,
    submit,
    reset,
    result,
  };
}
