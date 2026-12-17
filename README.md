# APEX — Vertical Jump Lab

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Android Build](https://github.com/lksmxer/apex/actions/workflows/android-build.yml/badge.svg)](https://github.com/lksmxer/apex/actions/workflows/android-build.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/lksmxer/apex/badge)](https://scorecard.dev/viewer/?uri=github.com/lksmxer/apex)

**Measure every jump. Find the deficit. Train the fix.**

A browser-based vertical-jump lab for volleyball and basketball athletes: mark takeoff and landing on a phone video, read jump height and a deficit report, then train the fix with a 4–8 week block. Everything runs client-side — no account, no backend, no upload — and every number stays in this browser.

![APEX landing page](./docs/screenshots/landing.jpg)

## Screenshots

All screens below show the built-in demo athlete (volleyball, outside hitter, 190 cm, 246 cm reach, 84 kg), loaded from **Data → Load demo**.

| Jump Lab | Deficit report |
| --- | --- |
| ![Jump Lab: eight jump tests](./docs/screenshots/lab.jpg) | ![Deficit report: primary limiter, evidence, intervention, drills, confidence](./docs/screenshots/results.jpg) |
| **Test runner** | **Training block** |
| ![Countermovement Jump test runner](./docs/screenshots/test-runner.jpg) | ![Program generator: Volleyball jump block, 6 weeks, 4 days per week](./docs/screenshots/program.jpg) |
| **Spike Lab** | **Gym tracker** |
| ![Spike Lab: contact height, reach ladder, arm-swing contribution](./docs/screenshots/spike.jpg) | ![Gym tracker: readiness check-in and rest timer](./docs/screenshots/gym.jpg) |
| **Athlete profile** | **Data and backup** |
| ![Athlete profile: Demo Athlete](./docs/screenshots/athlete.jpg) | ![Data: export JSON/CSV, import, load demo, clear](./docs/screenshots/data.jpg) |

<p align="center"><img src="./docs/screenshots/landing-mobile.jpg" width="300" alt="Landing page on a phone"></p>

## Design

The app and the landing page share one design system. Tokens live in `src/styles/globals.css` (app) and `src/landing/landing.css` (landing); change them in one place and every screen follows.

| Role | Token | Value |
| --- | --- | --- |
| Ground ("soot") | `--canvas` / `--p-bg` | `#0f0f0f` |
| Surface | `--surface-track` / `--p-surface` | `#1a1a1a` |
| Ink | `--ink` / `--p-ink` | `#ffffff` |
| Muted ink | `--ink-muted` / `--p-muted` | `#9a9a9a` / `#8f8f8f` |
| Accent and action | `--primary` / `--p-accent` | `#dafa9c` |
| Hairline | `--hairline` | `#2a2a2a` |

- **Type:** Reddit Sans for display and text (display weight 500, tight tracking), JetBrains Mono for labels, data and numbers.
- **Shape:** soft radii, solid lime primary buttons, dark inputs with hairline borders, one 2 px lime focus ring.
- **Landing page:** a centred hero with a live Jump Lab result window, the eight-test app frame, four feature cards, the deficit-report split, a scroll-lit statement, an open FAQ and a lit-ground close. Source: `src/landing/landing.html` + `src/landing/landing.css`, mounted by `src/pages/Landing.tsx`.
- **Truthful mocks:** the hero, app frame and feature cards show the same numbers the app prints for the demo athlete — the `Reactive / stiffness deficit` report, `40.0 cm` CMJ, `0.83` drop-jump RSI, the 6-week volleyball block and the gym PR tiles. `src/landing/landingContent.test.ts` rebuilds every shown value from `seed.ts`, `deficitEngine.ts`, `jumpTests.ts` and `drills.ts` and fails if the page drifts.
- **Kit:** the landing page is built on the `taste-skill` (`design-taste-frontend` 2.5.1, MIT) kit; its runtime files are vendored under `public/assets/`, trimmed to what the page actually loads. `DESIGN.md` is a design-language analysis (an homage to Arc's farewell page, unrelated to The Browser Company) reproduced verbatim under its own `getdesign.md` license.

## Features

- **Eight jump tests** — Countermovement Jump, Abalakov Jump, Squat Jump, Drop Jump, Single-Leg Jump, Approach Jump, Loaded Jump and Repeated Hops. Each test has its own protocol, coaching cues, common faults and one primary metric.
- **Jump height from a phone video** — native `<video>` with `requestVideoFrameCallback` and ±1 / ±10 frame stepping. **Automatic detection** plays the clip through at up to 3×, tracks the body by torso template matching and lists every jump it finds; pick the jump to score, then fine-tune the frames by hand. Drop jumps measure floor contact time; repeated hops measure every hop's height and the height lost.
- **Plain-language inputs** — jump height in centimetres and seconds are the main inputs; specialist measurements (air time, RSI-mod, flight time) sit under "Other ways to measure".
- **Deficit engine** — a rule-based, prioritised read across nine categories (strength, elastic / SSC, reactive / stiffness, asymmetry, approach, arm swing, force, velocity, conditioning). It names one primary limiter with its evidence, an intervention, suggested drills and a confidence figure; other flags are listed as secondary. A screening flag, not a diagnosis.
- **Program generator** — builds a 4, 6 or 8 week block from the deficit profile, sport, position, experience, days per week and equipment (bodyweight, basic gym, full gym). Sessions send straight to the gym tracker.
- **Spike Lab** — contact height and standing-reach ladder, arm-swing contribution, a 12-point technique checklist, a ranked "fix next" list with drills and cues. **Pose checks** run MediaPipe Pose Landmarker (vendored under `public/pose/`, WASM on the device) on a side or behind clip for standing spikes and a side clip for wall arm swings; findings can fill the checklist for you to edit. The approach jump can be measured from video too.
- **Approach rhythm trainer** — WebAudio clicks for a 3- or 4-step approach that accelerates into the plant, with adjustable plant tempo, rest between reps and visual beat chips.
- **Gym tracker** — about 40 exercises, sets / reps / load / RPE logging, rest timer, readiness check-in (1–5), personal-best tiles (heaviest lift, most reps, best e1RM, best jump / RSI), recent workouts, volume-by-category chart, weekly calendar and streak.
- **Data portability** — JSON export and import with validation, OpenGym-friendly CSV export, load the demo athlete, or clear everything. State lives in `localStorage` on this device only.

## Quick start

Requires Node **22.12+** (or 24 / 26).

```bash
# Clone the repository
git clone https://github.com/lksmxer/apex.git
cd apex

# Install dependencies
npm install

# Start the local dev server
npm run dev

# Run the unit tests (Vitest)
npm run test

# Production build (web + PWA assets)
npm run build

# Preview the production build
npm run preview
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run test` | Vitest unit tests (formulas, metrics, jump detection, pose checks, spike scoring, landing content) |
| `npm run build` | Type-check (`tsc --noEmit`) then Vite production build into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |

## Android build (Capacitor)

The APK is built on version tags (`v*`) by `.github/workflows/android-build.yml`, attested and attached to the GitHub release. To build locally:

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease
```

## Formulas

| Quantity | Formula |
| --- | --- |
| Jump height (m) | `h = g·t² / 8` (flight-time method) |
| RSI | jump height (m) / ground contact time (s) |
| RSI-mod (CMJ) | jump height (m) / time-to-takeoff (s) |
| SSC efficiency | `(CMJ − SJ) / SJ × 100` |
| Bilateral deficit index | `(1 − (L + R) / bilateral) × 100` |
| Asymmetry | `|L − R| / max(L, R) × 100` |
| Peak power (Sayers) | `60.7·JH(cm) + 45.3·mass(kg) − 2055` |
| e1RM (Epley) | `weight × (1 + reps / 30)` |
| Loaded force–velocity | linear regression of jump height vs. added load; slope, F0 and a Pmax estimate |

## Security and supply chain

- **Client-side only** — no server, no accounts, no analytics. Videos are never stored; only frame timestamps and computed metrics reach `localStorage`.
- **Dependencies** — Dependabot alerts and updates are enabled; `npm audit` runs against the committed lockfile (currently 0 known vulnerabilities).
- **Android releases** — every APK is attested via GitHub Artifact Attestations (SLSA provenance). Verify with `gh attestation verify app-release.apk --repo lksmxer/apex`.
- **OpenSSF Scorecard** — runs weekly (`.github/workflows/scorecard.yml`) to watch branch protection, dependency pinning and token permissions.
- **Reporting** — see [SECURITY.md](./SECURITY.md) for private vulnerability reporting.

## Project structure

```text
apex/
├─ DESIGN.md                      # design-language analysis (own licence)
├─ docs/screenshots/              # the images in this README
├─ src/
│  ├─ components/                 # SectionHeader, BottomActionBar, MetricCard, RhythmTrainer, SpikeVideoChecks
│  ├─ data/                       # jumpTests.ts, exercises.ts, drills.ts
│  ├─ landing/                    # landing.html, landing.css, landingContent.test.ts
│  ├─ lib/                        # formulas, metrics, norms, deficitEngine, programGenerator, jumpDetect,
│  │                              # poseCheck, spikeScoring, storage, seed, types (+ tests)
│  ├─ pages/                      # Landing, AthleteProfile, JumpLab, TestRunner, Results, Program,
│  │                              # SpikeLab, GymTracker, DataSettings
│  └─ styles/globals.css          # design tokens + app type
├─ public/
│  ├─ assets/                     # vendored taste-skill runtime, trimmed to what the landing loads
│  ├─ pose/                       # vendored MediaPipe Pose Landmarker runtime + lite model
│  └─ icons/, manifest.webmanifest, share.jpg
├─ android/                       # Capacitor native project
└─ .github/workflows/             # Pages deploy, Android APK + release, OpenSSF Scorecard
```

## Known limitations

- Flight-time jump height is an estimate and can overestimate when landing with flexed knees. Film at ≥120 fps and land in the same extended position.
- Automatic jump detection is a torso-template tracker, not a motion-capture system: a clip with several people, heavy cuts or a moving camera may need manual frame fine-tuning.
- Pose checks (arm swing, spike technique) are single-camera estimates from MediaPipe landmarks, meant to fill a checklist you review, not a lab measurement.
- Loaded-jump force–velocity values are simplified estimates, not force-plate measurements.
- Norms are reference bands from published combine and benchmark data, not individual medical assessment.
- Results are training guidance, not a medical or lab-grade assessment.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

Dual-licensed under the [Apache License 2.0](./LICENSE-APACHE) and the [MIT License](./LICENSE-MIT). See [LICENSE](./LICENSE).
