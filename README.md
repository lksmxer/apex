# APEX — Vertical Jump Lab

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/lksmxer/apex/badge)](https://scorecard.dev/viewer/?uri=github.com/lksmxer/apex)

**Measure every jump. Find the deficit. Train the fix.**

A browser-based vertical-jump measurement, deficit-diagnosis and training tool for volleyball and basketball athletes — with a spike/arm-swing lab and a local-first gym tracker. Everything runs client-side: no account, no backend, no cloud.

> **Design credit:** The visual language is an homage to Arc's farewell page. APEX is not affiliated with The Browser Company.

---

## ✨ Features

- **Eight Jump Tests** — CMJ, Abalakov, Squat Jump, Drop Jump, Single-Leg, Approach, Loaded, and Repeated Hops.
- **Video Frame Marking** — Native `<video>` + `requestVideoFrameCallback`, ±1 / ±10 frame stepping, takeoff/landing markers, and live flight-time height calculation.
- **Deficit Engine** — A rule-based, prioritized diagnosis (strength, elastic, reactive, asymmetry, approach, arm-swing, force, velocity, conditioning) with evidence and interventions.
- **Program Generator** — 4/6/8-week training blocks built from the deficit profile, sport, position, experience, and equipment; sessions export directly to the gym tracker.
- **Spike Lab** — Arm-swing recommendation, contact height, approach advantage, and a 0–100 technique score across six dimensions with drill prescriptions.
- **Gym Tracker** — Exercise library (~40), set/reps/load/RPE logging, rest timer, PR detection, volume-by-category chart, weekly calendar, streak, and readiness check-in.
- **Data Portability** — JSON export/import, CSV export (OpenGym-friendly columns), clear data, and demo seed.

## 🚀 Quick Start

```bash
# Clone the repository
git clone https://github.com/lksmxer/apex.git
cd apex

# Install dependencies (Node 20+ recommended)
npm install

# Start the local dev server
npm run dev

# Run formula unit tests (Vitest)
npm run test

# Build for production (Web + PWA)
npm run build
