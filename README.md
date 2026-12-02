# netplus-pbq-practice

A browser-based Cisco IOS terminal simulator for practising CompTIA Network+
(N10-009) performance-based questions (PBQs), plus a quick-fire command-recall
drill mode. Static site, no backend, deployable to GitHub Pages.

> **Unofficial.** This project is not affiliated with, endorsed by, or
> produced in partnership with CompTIA. "Network+" and "N10-009" are used
> only to describe the exam objectives being practised.

<!-- Screenshot placeholder: add a screenshot of the PBQ scenario view here. -->
<!-- Screenshot placeholder: add a screenshot of the command drill view here. -->

## What's here

- **PBQ scenarios** — a simulated Cisco IOS CLI (switch/router prompts, mode
  transitions, command abbreviation, running-config vs. startup-config) with
  a ticket, a checklist, hints, and a grader that checks your final device
  state against the expected fix — including the classic traps (an unsaved
  config change, `10-20,99` typed instead of `10,20,99`).
- **Command drills** — multiple-choice recall drills for the OS-level and
  Cisco `show` commands N10-009 expects you to know from memory (not a CLI
  simulation).

Everything is data-driven: the IOS engine (`src/engine/`) never needs to
change to add a new PBQ scenario or drill set.

## Running locally

```bash
npm install
npm run dev        # starts the Vite dev server
```

Other scripts:

```bash
npm run lint          # oxlint
npm run format:check  # oxfmt --check
npm run typecheck     # tsc --noEmit
npm test              # vitest --run
npm run build         # typecheck + production build
```

## Adding a new PBQ scenario

1. Create `src/scenarios/<your-scenario-id>/scenario.ts` exporting a
   `Scenario` (see `src/scenarios/types.ts`): the devices (via
   `DeviceInit` — hostname, VLANs, interfaces, optional MAC table), the
   ticket text, checklist, hints, and an SVG topology description.
2. Create `src/scenarios/<your-scenario-id>/grader.ts` exporting a
   `grade(devices) => GraderResult` function: a list of declarative checks
   against the devices' final `running`/`startup` config, each with a
   pass/fail and an explanation.
3. Register both in `src/scenarios/index.ts`'s `scenarios` array.

You should not need to touch `src/engine/` — if a scenario needs an IOS
command the engine doesn't support yet, that's the one case where the
engine itself grows.

## Adding a new command drill

Add a `DrillSet` (see `src/drills/types.ts`) to `src/drills/`, each
question a prompt with multiple-choice options, a `correctIndex`, and an
explanation. Register it in `src/drills/index.ts`'s `drillSets` array.

## Source material

`docs/netplus-pbq-packet-tracer-lab.md`, `docs/netplus-pbq-paste-blocks.md`,
and `docs/network-commands-muscle-memory.md` hold the original scenario
write-ups and starting configs the in-app scenarios and drills are built
from.
