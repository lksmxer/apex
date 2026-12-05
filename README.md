# APEX — Vertical Jump Lab

Measure every jump. Find the deficit. Train the fix.

A browser-based vertical-jump measurement, deficit-diagnosis and training tool for volleyball and
basketball athletes — with a spike/arm-swing lab and a local-first gym tracker. Everything runs
client-side: no account, no backend, no cloud.

> **Design credit:** The visual language is an homage to Arc's farewell page. APEX is not affiliated
> with The Browser Company. The `DESIGN.md` analysis file is reproduced verbatim under its own
> `getdesign.md` license; see its `analyzedBy`, `source` and `license` lines.

---

## Getting started

```bash
npm install
npm run dev        # local dev server
npm run build      # type-check + production build
npm run preview    # preview the production build
npm run test       # run formula unit tests (Vitest)
```

Requires Node 18+ (Node 20 recommended for the deploy workflow).

## What's inside

- **Eight jump tests** — CMJ, Abalakov, Squat Jump, Drop Jump, Single-Leg, Approach, Loaded, Repeated Hops.
- **Video frame marking** — native `<video>` + `requestVideoFrameCallback`, ±1 / ±10 frame stepping,
  takeoff/landing markers, live flight-time height. Videos never leave the device.
- **Manual entry** — flight time, jump height, or contact time directly.
- **Deficit engine** — a rule-based, prioritized diagnosis (strength, elastic, reactive, asymmetry,
  approach, arm-swing, force, velocity, conditioning) with evidence and interventions.
- **Program generator** — 4/6/8-week blocks built from the deficit profile, sport, position,
  experience and equipment; sessions export to the gym tracker.
- **Spike Lab** — arm-swing recommendation, contact height, approach advantage, and a 0–100 technique
  score across six dimensions with drill prescriptions.
- **Gym tracker** — exercise library (~40), set/reps/load/RPE logging, rest timer, PR detection,
  volume-by-category chart, weekly calendar, streak, readiness check-in.
- **Data** — JSON export/import, CSV export (OpenGym-friendly columns), clear data, demo seed.

## Formulas

| Quantity | Formula |
|---|---|
| Jump height (m) | `h = g·t²/8` (flight-time method) |
| RSI | `jump height (m) / ground contact time (s)` |
| RSI-mod (CMJ) | `jump height (m) / time-to-takeoff (s)` |
| SSC efficiency | `((CMJ − SJ) / SJ) × 100` |
| Bilateral deficit index | `(1 − (L + R) / bilateral) × 100` |
| Asymmetry | `|L − R| / max(L, R) × 100` |
| Peak power (Sayers) | `60.7·JH(cm) + 45.3·mass(kg) − 2055` |
| e1RM (Epley) | `weight × (1 + reps/30)` |
| Loaded FV | linear regression of jump height vs added load; slope, F0 and a Pmax estimate |

## Data privacy

- All data lives in `localStorage`. No analytics, no tracking, no server.
- Videos are **not** stored — only frame timestamps and computed metrics.
- Export regularly; clearing site data deletes everything.

## Deployment

GitHub Pages is wired up in `.github/workflows/deploy.yml` (build + `actions/deploy-pages`). In the
repo go to **Settings → Pages → Source: GitHub Actions**, then push to `main`.

`vite.config.ts` sets `base: './'` and routing uses `HashRouter`, so the build works at
`https://<user>.github.io/<repo>/` and on a custom domain without extra config.

## Limitations

- Flight-time jump height is an estimate and can overestimate when landing with flexed knees. Film at
  ≥120 fps and land in the same extended position you took off from.
- Loaded-jump force–velocity values are simplified estimates, not force-plate measurements.
- Norms are reference bands from published combine/benchmark data, not individual medical assessment.
- MediaPipe pose analysis is not wired in this build; the frame-marking path is self-contained.
- Results are training guidance, not a medical or lab-grade assessment.
