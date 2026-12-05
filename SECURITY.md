# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in APEX Vertical Jump Lab, please
report it responsibly using GitHub's private vulnerability reporting:

1. Go to the repository's **Security** tab.
2. Click **Report a vulnerability**.
3. Fill in the details and submit.

This opens a private security advisory that is visible only to the maintainers.
Please include as much of the following as you can:

- A clear description of the issue and its potential impact.
- Steps to reproduce it (or a proof of concept).
- The affected version(s), if known.
- Any suggested fix, if you have one.

We aim to acknowledge reports within a few days and to ship a fix with
coordinated disclosure as soon as possible. Please do not open a public issue
or publish details before a fix is released.

## Supported Versions

| Version               | Supported |
| --------------------- | --------- |
| Latest `main` branch  | ✅        |
| Latest release        | ✅        |
| Older releases        | ❌        |

Only the latest `main` branch and the latest tagged release receive security
fixes. Please upgrade to the latest release before reporting an issue.

## Security Posture

- **SLSA provenance:** release artifacts are built in CI with provenance so you
  can verify where an APK came from and how it was built.
- **OpenSSF Scorecard:** the repository is evaluated with the
  [OpenSSF Scorecard](https://securityscorecards.dev/) to measure and improve
  its security hygiene over time.
- APEX is a client-side application with no backend or cloud sync, so many
  classes of server-side vulnerabilities do not apply. User data is stored
  locally in the browser and never transmitted.
