# Contributing to APEX Vertical Jump Lab

Thanks for your interest in contributing! APEX is a React + Vite + Capacitor
application that ships as both a web app and an Android APK.

## Getting Started

```bash
# Install dependencies
npm install

# Start the local dev server
npm run dev
```

Requires Node 18+ (Node 20 recommended). Open the URL printed by Vite to see
the app with hot reload.

## Running Tests

```bash
npm run test
```

This runs the Vitest suite (currently the formula and deficit-engine unit
tests). Before opening a PR you should also run a type-checked production
build:

```bash
npm run build
```

## Building for Android

The native Android project lives in the `android/` directory and is kept in
sync with the web build via Capacitor:

```bash
npm run build        # build the web assets
npx cap sync android # copy them into the Android project
```

Then open `android/` in Android Studio, or build from the command line:

```bash
cd android
./gradlew assembleDebug
```

Release APKs are built automatically by the `android-build.yml` GitHub Action
whenever a `v*` tag is pushed.

## Pull Request Process

1. **Fork** the repository to your own account.
2. **Create a branch** for your change, e.g.
   `git checkout -b fix/tab-track-overflow`.
3. **Make your changes**, keeping commits small and clearly described.
4. **Run the checks** before opening a PR:
   ```bash
   npm run test
   npm run build
   ```
5. **Push** your branch and **open a pull request** against `main`.
6. In the PR description, explain what you changed and why, and include
   screenshots or reproduction steps where relevant.

### Guidelines

- Keep the existing code style and project structure.
- Don't hand-edit generated files (such as the `android/` build output or the
  `dist/` folder).
- Add or update tests for any behavior you change.
- Be respectful and constructive in discussions.
