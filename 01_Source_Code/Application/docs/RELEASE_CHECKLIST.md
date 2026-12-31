# AXIOM ZERO Mobile — Release Readiness Checklist (M8)

This document tracks what is **verified complete** and what **still requires human/production action** before publishing a signed citizen-only Android release APK (`ADR-016`).

## 1. Verified Ready (Automated & Build Checks)

- [x] **Citizen-only scope (`ADR-016`):** Zero officer screens, credentials, or privileged endpoints in production builds.
- [x] **Dependency security:** `npm audit` = **0 vulnerabilities** and `npm audit --omit=dev` = **0 vulnerabilities** (dev-only `jsdom` upgraded to `^28.1.0`, resolving `parse5` `GHSA-wp8c-jm64-5g84`).
- [x] **Type safety & automated suite:** `npm run typecheck` = **0 errors**; `npm test` = **15/15 files, 106/106 tests PASS**.
- [x] **Production bundle leak scan:** `npm run build` clean; zero `Officer Portal`, `M1 Diagnostics`, `ComponentShowcase`, `hotspots`, `policies/activate`, `clock/advance`, `security-events`, `/api/governance/drafts`, or `/tasks` references (only defensive lowercase `x-officer-token` key inside `src/security/redact.ts`).
- [x] **Transport & backup hardening:** Main `network_security_config.xml` enforces `cleartextTrafficPermitted="false"` with system trust anchors only; `AndroidManifest.xml` sets `android:allowBackup="false"`. Debug cleartext rules exist solely in `android/app/src/debug/`.
- [x] **R8/ProGuard unsigned release build:** `npm run cap:build && gradlew assembleRelease` succeeds (`app-release-unsigned.apk`, `1,228,581` bytes, `minifyEnabled true`, `lintVitalRelease` clean). Capacitor consumer ProGuard rules preserve `com.axiomzero.mobile.AxiomAudioPlugin` and its `@PluginMethod` entries in `seeds.txt`.
- [x] **Branding & UX polish (`M6.1–M6.4`):** Adaptive launcher icon (navy `#0F1F30` + white/emerald chevron + Android 13 monochrome layer), zero-delay branded `Theme.SplashScreen`, precomposed Marathi `ॲ` (`U+0972`), localized EN/MR/HI statuses & priorities, direct resolution confirmation question, non-fixed flex `BottomNav`, default complaint-language sync (`UX-18`), `800ms` offline-flicker debounce (`UX-19`), and optional 6-tap voice review shortcut (`UX-20`).
- [x] **Offline duplicate safety (`ADR-017` / `ADR-019`):** Local Keystore-encrypted pending queue, capability probing, `originalAttemptProtected` guard across backend `E05=OFF → ON` transitions, and non-rotating `C12` ticket access recovery.

## 2. Required Before Signing & Public Launch (Pending / Human-Only)

- [x] **Branch reconciliation:** All historical feature branches consolidated into `main` at `087be5b` (PR #7 & PR #8) and merged branches deleted.
- [x] **GitHub Actions CI:** `.github/workflows/ci.yml` configured (typecheck, Vitest, `npm audit`, production leak scan, unsigned R8 release build).
- [x] **Env-var release signing config:** `android/app/build.gradle` reads `AXIOM_RELEASE_STORE_FILE`, `AXIOM_RELEASE_STORE_PASSWORD`, `AXIOM_RELEASE_KEY_ALIAS`, `AXIOM_RELEASE_KEY_PASSWORD` safely (builds unsigned when unset). `.env.production.example` added; `.env.production` & `*.p12` added to `.gitignore`.
- [ ] **Production HTTPS configuration:** Build production assets with approved HTTPS backend origins (`VITE_API_BASE_URL`, `VITE_ALLOWED_ORIGINS`) and verified backend extension flags (`VITE_EXT_E01`, `VITE_EXT_E05`).
- [ ] **Sync production assets before signing:** Always run `npm run cap:build` (never `cap:debug`) immediately prior to building a release APK so debug diagnostics are excluded.
- [ ] **Release signing keystore:** Generate a release keystore outside Git, back it up securely, and supply the four `AXIOM_RELEASE_*` env vars (never commit `.jks` or passwords).
- [ ] **Clean install & upgrade test:** Install the signed release APK on a clean Android device, test upgrade over a prior signed build, and confirm Keystore-backed tickets/drafts survive upgrades.
- [ ] **Human multilingual speech STT (`M7`):** Verify real human Marathi, Hindi, and mixed-language voice complaints against live backend STT.
- [ ] **30s+ handset recording soak (`M7`):** Record 30+ seconds continuously via the physical Android microphone and verify playback, upload, and cleanup.
- [ ] **Fresh-install permissions (`M7`):** Visually verify `UX-06` mic rationale on a fresh install and test permanent mic denial → OS Settings redirect (ColorOS blocks `adb shell pm revoke`).
- [ ] **Officer website visual check (`M7`):** Visually confirm a mobile-created complaint renders properly in the officer `/console` UI in a browser.
- [ ] **Flaky cellular / real-world soak (`M7`):** Verify slow/interrupted mobile data submissions, app force-stop/restart recovery, and final independent security/privacy review.

## 3. Release Build Commands (After Approval & Keystore Setup)

```bash
# 1. Clean verify
npm run typecheck
npm test
npm audit

# 2. Build production web bundle against approved HTTPS origins & sync Android
VITE_API_BASE_URL=https://<approved-domain> \
VITE_ALLOWED_ORIGINS=https://<approved-domain> \
VITE_EXT_E01=true \
VITE_EXT_E05=true \
npm run cap:build

# 3. Build release artifact (configure signingConfigs.release via env vars)
cd android && ./gradlew assembleRelease
```

Never push release signing keys, production tokens, `.env` files, or real citizen data to Git.
