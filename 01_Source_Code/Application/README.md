# AXIOM ZERO Mobile

Official **citizen-only** Android application for the AXIOM ZERO grievance redressal platform, built with Vite, React, TypeScript (strict), Tailwind CSS, and Capacitor Android.

> **Scope (`ADR-016`):** The officer console (`O01–O13`, policy administration, interdepartmental tasks, field evidence review, hotspots, and escalation clock) remains **exclusively on the existing website** (`agentic-ai-grievance-demo`). The mobile app handles public and citizen-authenticated workflows only (`X-Ticket-Token`).

## Architecture & Tech Stack

- **UI & Build:** Vite 8, React 19, TypeScript 5.8 (strict), Tailwind CSS 4 (bundled locally)
- **Native Runtime:** Capacitor 9 Android (`CapacitorHttp` native transport, zero backend CORS changes)
- **Voice Capture:** Zero-dependency local Capacitor plugin (`AxiomAudioPlugin.java`, Android `MediaRecorder` `audio/mp4` + `MediaPlayer`, app-private cache cleanup)
- **Photo & Video Evidence:** Local Capacitor plugin (`AxiomCameraPlugin.java`) that opens the phone's camera app; no `CAMERA` permission, photos and recorded videos are re-encoded to fit the upload limit and remove location data (videos with AndroidX Media3)
- **Secure Storage:** Android Keystore-backed encrypted storage (`@aparajita/capacitor-secure-storage`) for ticket access tokens, pending E05 submission credentials, and unsent drafts (memory-only fallback if unavailable; never plaintext)
- **CI & Quality:** GitHub Actions (`.github/workflows/ci.yml`), Vitest + React Testing Library (`17` suites, `138` tests), `npm audit` = `0` vulnerabilities

## Development Connectivity

- **Physical Android device (primary):** USB with `adb reverse tcp:5050 tcp:5050` → `http://127.0.0.1:5050`
- **Physical device over Wi-Fi (debug builds only):** set `VITE_DEV_HTTP_HOST=<private IPv4>` and `VITE_API_BASE_URL=http://<same IP>:5050` in the shell for both `npm run cap:debug` and `gradlew assembleDebug`. Traffic is unencrypted, so use a trusted network and never commit the address
- **Android emulator:** `http://10.0.2.2:5050`
- **Release builds:** HTTPS only (`cleartextTrafficPermitted="false"`), `android:allowBackup="false"`, zero debug diagnostics or dev endpoint controls

## Commands

```bash
npm ci
npm run typecheck      # Strict TypeScript check
npm test               # Vitest unit & component suite (138 tests)
npm audit              # Dependency security audit (0 vulnerabilities)
npm run build          # Production web bundle (tree-shakes dev tools)
npm run cap:debug      # Debug web build + Capacitor Android sync
npm run cap:build      # Production web build + Capacitor Android sync
cd android && ./gradlew assembleDebug
```

## Release Signing (Production APK)

Release builds read signing credentials **strictly from environment variables** (never commit keystores or passwords):

```bash
# Generate keystore OUTSIDE the repository:
keytool -genkeypair -v -keystore /secure/path/axiom-zero-release.jks \
  -alias axiom-zero -keyalg RSA -keysize 2048 -validity 10000

# Build signed release APK:
export AXIOM_RELEASE_STORE_FILE=/secure/path/axiom-zero-release.jks
export AXIOM_RELEASE_STORE_PASSWORD="<store-password>"
export AXIOM_RELEASE_KEY_ALIAS="axiom-zero"
export AXIOM_RELEASE_KEY_PASSWORD="<key-password>"

VITE_API_BASE_URL=https://<approved-domain> \
VITE_ALLOWED_ORIGINS=https://<approved-domain> \
VITE_EXT_E01=true VITE_EXT_E05=true \
npm run cap:build
cd android && ./gradlew assembleRelease
```

Without those four variables set, `./gradlew assembleRelease` produces an **unsigned** R8-minified APK (`app-release-unsigned.apk`) for CI and verification.

## Downloadable APK (GitHub Releases)

The **Release APK** workflow (`.github/workflows/release-apk.yml`) runs the tests, builds an APK and puts it on the repository's **Releases** page. Start it from **Actions → Release APK → Run workflow**, or push a tag such as `v1.0.0`.

| Server address | Result |
| --- | --- |
| `http://` on a private network | Demo APK (debug build), published as a pre-release. Works only on the same network as the server |
| `https://` | Signed production APK, saved as a **draft** until the owner publishes it |

Settings → Secrets and variables → Actions:

| Name | Kind | Needed for |
| --- | --- | --- |
| `APK_SERVER_URL` | Variable | Both. Never commit a LAN address; set it here or type it when starting the workflow |
| `DEMO_KEYSTORE_BASE64` | Secret | Demo. Base64 of a standard Android `debug.keystore`, so each new APK can update the last one |
| `AXIOM_RELEASE_KEYSTORE_BASE64`, `AXIOM_RELEASE_STORE_PASSWORD`, `AXIOM_RELEASE_KEY_ALIAS`, `AXIOM_RELEASE_KEY_PASSWORD` | Secrets | Production |

## Branch Strategy & Milestones

- All historical feature branches were consolidated into `main` at `087be5b` (PR #7 & PR #8).
- Active work uses short-lived `feat/*` branches targeting `main` via pull request with passing CI.
- Existing milestone numbering `M0–M8` is preserved (`M4 Officer Application` is permanently `OUT_OF_SCOPE — Website Only`).

## Project Memory & Governance

- [AGENTS.md](AGENTS.md) — Permanent rules, read-only backend boundary & Perlica workflow
- [PROGRESS.md](PROGRESS.md) — Completed phases, verification status & tracked follow-ups
- [DECISIONS.md](DECISIONS.md) — Architecture Decision Records (`ADR-001`–`ADR-020`)
- [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) — M8 release readiness checklist
- [docs/FEATURE_PARITY.md](docs/FEATURE_PARITY.md) — Source-verified citizen parity & `E01–E07` audit matrix
- [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md) — Backend API contracts
- [docs/BASELINE.md](docs/BASELINE.md) — Read-only backend baseline references
- [docs/M6_UX_AUDIT.md](docs/M6_UX_AUDIT.md) — Citizen UX audit & M6.2–M6.4 verification

The backend repository (`agentic-ai-grievance-demo`) is **strictly read-only** under this project scope.
