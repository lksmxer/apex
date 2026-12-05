# PLAN.md

## Architecture

- **Stack:** Vite + React 18 + TypeScript, Tailwind CSS (custom tokens), react-router-dom (HashRouter), Zustand + persist, Recharts, lucide-react, date-fns, Vitest.
- **Base path:** `base: './'` so the build works under any GitHub Pages subpath. HashRouter avoids SPA 404s.
- **No backend.** State persists to localStorage via Zustand persist. Videos are never stored — only frame timestamps and computed metrics.

## Routes (HashRouter)

| Route | Page | Purpose |
|---|---|---|
| `/` | Landing | Hero, sticky tab track, feature grid, timeline, FAQ, footer |
| `/athlete` | AthleteProfile | Name, sport, position, height, reach, mass, experience, handedness |
| `/lab` | JumpLab | Eight jump test cards |
| `/lab/:testId` | TestRunner | Video frame marking + manual entry, save session |
| `/results` | Results | Deficit report, norms chart, sessions |
| `/program` | Program | 4/6/8-week block, send sessions to gym |
| `/spike` | SpikeLab | Arm-swing recommendation + technique score |
| `/gym` | GymTracker | Logging, rest timer, PRs, volume, readiness |
| `/data` | DataSettings | Export/import JSON, CSV, clear, demo seed |

## Data model

`src/lib/types.ts` holds `AthleteProfile`, `JumpSession`, `Deficit`, `DeficitReport`, `Workout`, `Session`, `Week`, `Program`, `Settings`, and canonical `MetricKeys`. The Zustand store (`src/lib/storage.ts`) persists `athlete`, `sessions`, `workouts`, `program`, and `settings`.

## Build order

1. Config (package, vite, tsconfig, tailwind, postcss) → 2. DESIGN.md copied verbatim → 3. `globals.css` tokens → 4. `lib/` (types, formulas, norms, metrics, deficitEngine, programGenerator, spikeScoring, storage, seed) → 5. `data/` (jumpTests, exercises, drills) → 6. `components/` → 7. `pages/` → 8. `App.tsx` + `main.tsx` → 9. tests, README, deploy workflow.

## Key deviations from the spec's file map (documented)

- `tailwind.config.js` (JS, not `.ts`) to avoid ESM/TS config-loader friction.
- Added `src/lib/types.ts` and `src/lib/metrics.ts` to keep shared types and the per-test metric computation clean.
- The deficit report is derived from sessions on demand (not persisted separately); the demo seed still surfaces a full report via its sessions.
