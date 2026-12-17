# APEX — Vertical Jump Lab

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Android Build](https://github.com/lksmxer/apex/actions/workflows/android-build.yml/badge.svg)](https://github.com/lksmxer/apex/actions/workflows/android-build.yml)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/lksmxer/apex/badge)](https://scorecard.dev/viewer/?uri=github.com/lksmxer/apex)

**Measure every jump. Find the deficit. Train the fix.**

A browser-based vertical-jump measurement, deficit-diagnosis and training tool for volleyball and basketball athletes — with a spike/arm-swing lab and a local-first gym tracker. Everything runs client-side: no account, no backend, no cloud.

> **Design credit:** The app and landing share one design system — soot ground `#0f0f0f`, lime accent `#dafa9c`, Reddit Sans + JetBrains Mono, soft radii. The landing page is built on the `taste-skill` (`design-taste-frontend` 2.5.1, MIT) kit; the kit's runtime files are vendored, trimmed to what the page loads, under `public/assets/`. The `DESIGN.md` analysis file (an homage to Arc's farewell page, unrelated to The Browser Company) is reproduced verbatim under its own `getdesign.md` license.

---

## 🎨 Design system

- **Landing page** — centred hero with a live Jump Lab result window, the app frame (test list beside the open report), four feature cards whose mocks show the demo athlete's real results, limiter, program settings and gym PRs (guarded by `src/landing/landingContent.test.ts`), the deficit-report split, a statement moment that lights up on scroll, an open FAQ, and a lit-ground close. Source: `src/landing/landing.html` + `src/landing/landing.css`, mounted by `src/pages/Landing.tsx`.
- **App screens** — every route (`#/athlete`, `#/lab`, `#/results`, `#/program`, `#/spike`, `#/gym`, `#/data`) uses the same theme through the CSS tokens and type classes in `src/styles/globals.css`; change a token there and the whole app follows.

## ✨ Features

- **Eight Jump Tests** — CMJ, Abalakov, Squat Jump, Drop Jump, Single-Leg, Approach, Loaded, and Repeated Hops.
- **Video Frame Marking** — Native `<video>` + `requestVideoFrameCallback`, ±1 / ±10 frame stepping, takeoff/landing markers, and live flight-time height calculation. **Automatic detection** plays the clip through at up to 3× (no upload, no models), tracks the body by torso template matching and lists every jump it finds: pick the jump to score, then fine-tune the frames by hand. Drop jumps get the floor contact time between the step-off and the rebound; repeated hops get every hop's height.
- **Plain-language inputs** — jump height in centimetres and seconds are the main inputs for every test (heights → drop-off %, rebound height + time on the floor → rebound score); specialist measurements (air time, RSI, flight time) sit under "Other ways to measure".
- **Spike Lab video checks** — MediaPipe Pose Landmarker (vendored under `public/pose/`, runs in WASM on the device) finds shoulders, elbows, wrists, hips, knees and ankles in a phone clip and measures the arm swing for a standing air spike from the side and from behind, or a kneeling wall arm swing from the side; its findings fill the technique checklist for you to edit. The approach jump can be measured from video too (same jump finder as the Jump Lab) and fills the approach-jump number.
- **Approach rhythm trainer** — WebAudio clicks for a 3- or 4-step approach that accelerates into the plant, with adjustable plant tempo, rest between reps and visual beat chips.
- **Deficit Engine** — A rule-based, prioritized diagnosis (strength, elastic, reactive, asymmetry, approach, arm-swing, force, velocity, conditioning) with evidence and interventions.
- **Program Generator** — 4/6/8-week training blocks built from the deficit profile, sport, position, experience, and equipment; sessions export directly to the gym tracker.
- **Spike Lab** — Arm-swing recommendation, contact height, approach advantage, and a 0–100 technique score across six dimensions with drill prescriptions.
- **Gym Tracker** — Exercise library (~40), set/reps/load/RPE logging, rest timer, PR detection, volume-by-category chart, weekly calendar, streak, and readiness check-in.
- **Data Portability** — JSON export/import, CSV export (OpenGym-friendly columns), clear data, and demo seed.

## 🚀 Quick Start


# Clone the repository
git clone https://github.com/lksmxer/apex.git
cd apex

# Install dependencies (Node 22.12+ or 24/26)
npm install

# Start the local dev server
npm run dev

# Run formula unit tests (Vitest)
npm run test

# Build for production (Web + PWA)
npm run build
📱 Android Build (Capacitor)
The Android APK is built automatically via GitHub Actions and attached to releases. To build locally:

bash
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease
🧮 Sports Science Formulas
Quantity	Formula
Jump height (m)	h = g·t²/8 (flight-time method)
RSI	jump height (m) / ground contact time (s)
RSI-mod (CMJ)	jump height (m) / time-to-takeoff (s)
SSC efficiency	((CMJ − SJ) / SJ) × 100
Bilateral deficit index	(1 − (L + R) / bilateral) × 100
Asymmetry	|L − R| / max(L, R) × 100
Peak power (Sayers)	60.7·JH(cm) + 45.3·mass(kg) − 2055
e1RM (Epley)	weight × (1 + reps/30)
Loaded FV	Linear regression of jump height vs. added load; slope, F0, and a Pmax estimate
🛡️ Security & Supply Chain
This repository uses verifiable supply-chain security:

SLSA Provenance: Every APK is attested via GitHub Artifact Attestations. Verify with gh attestation verify app-release.apk --repo lksmxer/apex.

OpenSSF Scorecard: Monitored weekly for branch protection, dependency pinning, and token permissions.

CodeQL: Automated static analysis on every push.

📄 License
This project is dual-licensed under the Apache License 2.0 and MIT License.

<details> <summary><strong>📂 Project Architecture (click to expand)</strong></summary>
text
apex/
├─ DESIGN.md                     # Design language specification
├─ src/
│  ├─ components/                # SectionHeader, BottomActionBar, MetricCard, RhythmTrainer, SpikeVideoChecks
│  ├─ landing/                   # Landing page markup, CSS and content test
│  ├─ lib/
│  │  ├─ formulas.ts             # Flight time, RSI, SSC, e1RM
│  │  ├─ deficitEngine.ts        # Rule-based diagnosis
│  │  └─ programGenerator.ts     # 4/6/8-week block builder
│  ├─ pages/                     # Landing, JumpLab, Results, SpikeLab, GymTracker
│  └─ data/                      # Jump tests, exercises, drills
├─ public/
│  ├─ assets/                    # Vendored taste-skill runtime, trimmed to what the page loads
│  └─ pose/                      # Vendored MediaPipe Pose Landmarker runtime and model
├─ android/                      # Capacitor native project
└─ .github/workflows/            # Deploy Web (Pages) + Build Android (APK) + OpenSSF Scorecard
</details><details> <summary><strong>⚠️ Known Limitations (click to expand)</strong></summary>
Flight-time jump height is an estimate and can overestimate when landing with flexed knees. Film at ≥120 fps and land in the same extended position.

Loaded-jump force–velocity values are simplified estimates, not force-plate measurements.

Norms are reference bands from published combine/benchmark data, not individual medical assessment.

Results are training guidance, not a medical or lab-grade assessment.

</details>
