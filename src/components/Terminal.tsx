import clsx from "clsx";
import { useEffect, useRef, useState } from "react";

import type { DeviceState } from "@/engine/types";
import { prompt as renderPrompt } from "@/engine/modes";
import { suggestCompletions } from "@/engine/completion";
import type { TranscriptLine } from "@/state/useScenarioSession";

export interface TerminalProps {
  device: DeviceState;
  transcript: TranscriptLine[];
  onRun: (line: string) => void;
}

export function Terminal({ device, transcript, onRun }: TerminalProps) {
  const [value, setValue] = useState("");
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const promptText = renderPrompt(device);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [transcript]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      const line = value;
      setValue("");
      setHistoryIndex(null);
      onRun(line);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (device.history.length === 0) return;
      const nextIndex =
        historyIndex === null ? device.history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setValue(device.history[nextIndex]);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex === null) return;
      const nextIndex = historyIndex + 1;
      if (nextIndex >= device.history.length) {
        setHistoryIndex(null);
        setValue("");
      } else {
        setHistoryIndex(nextIndex);
        setValue(device.history[nextIndex]);
      }
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const candidates = suggestCompletions(device, value);
      if (candidates.length === 1) {
        const tokens = value.trim().length === 0 ? [] : value.trim().split(/\s+/);
        const endsWithSpace = /\s$/.test(value);
        if (!endsWithSpace) tokens.pop();
        setValue([...tokens, candidates[0]].join(" ") + " ");
      }
    }
  }

  return (
    <div className="flex h-full flex-col rounded-lg border border-slate-700 bg-slate-950 font-mono text-sm text-slate-100">
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label="Terminal output"
        className="flex-1 overflow-y-auto p-3"
      >
        {transcript.map((line, i) => (
          <div
            key={i}
            className={clsx("whitespace-pre-wrap", line.kind === "error" && "text-red-400")}
          >
            {line.text}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-slate-700 p-2">
        <label htmlFor="terminal-input" className="shrink-0 select-none text-emerald-400">
          {promptText}
        </label>
        <input
          id="terminal-input"
          className="flex-1 bg-transparent text-slate-100 outline-none"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Command input"
        />
      </div>
    </div>
  );
}
