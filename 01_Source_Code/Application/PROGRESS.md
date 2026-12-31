# AXIOM ZERO Mobile — Progress Tracker

## Current State

- **Official Scope (`ADR-016`):** **Citizen-only Android app.** Officer console remains exclusively on the existing website. M4 is intentionally `OUT_OF_SCOPE`; do **not** create `feat/officer`.
- **Active Branch:** `feat/release-readiness` (branched from consolidated `main` `087be5b` — **PR ready for review, do not publish publicly without approval**)
- **Completed Phases:** M0–M6.4 consolidated into `main` (`087be5b` via PR #7 & PR #8; all merged branches deleted). **M7/M8 Release-Readiness prep** on `feat/release-readiness`: GitHub Actions CI, env-var release signing config, `.env.production.example`, updated `README.md`, unsigned R8 APK (`1,228,629` B, SHA-256 `25C37CF0...C90A88`), and [docs/M7_M8_TEST_REPORT.md](docs/M7_M8_TEST_REPORT.md).
- **Next Step:** Review & merge `feat/release-readiness` PR; complete human-only M7 checks (MR/HI/mixed speech STT, 30s+ handset mic soak, fresh-install permissions, browser `/console`, cellular soak) and supply production HTTPS origin + signing keystore for final signed M8 APK.

- **Camera evidence (`ADR-021`, `feat/camera-media`):** photo, video and file attachments implemented; automated, API, desktop-browser and handset photo/video checks `PASS`. Also stops unprotected first submissions when the server is unreachable (`ADR-022`). Removed the M1 diagnostics and M2 showcase screens with their sample data; only the dev server setting remains in debug builds. See section 4 of [M7_M8_TEST_REPORT.md](docs/M7_M8_TEST_REPORT.md).

## Phase Summary (M0–M8)

| Phase | Branch | Status | Notes |
| --- | --- | --- | --- |
| M0 | `develop` (`202ec43`) | `DONE` | Baseline (`53585aa` local vs `9af41e5` `origin/extensions`), API contracts, M0–M8 parity, memory docs, sanitized screenshots |
| M1 / M1.1 | `develop` (`4240d25`) | `DONE` | Foundation, Keystore storage, native HTTP, 3 physical-device defects fixed, verified on `CPH2661` |
| M2 / M2.1 | `develop` (`708539c`) | `DONE` | Semantic tokens, 18 reusable components, full-screen device previews approved |
| M3.1 | `feat/citizen` (`aceec83`) | `DONE` | Citizen shell, EN/MR/HI localization, independent complaint language, Keystore draft persistence, `initSecureStorage()` race fix, `Continue editing` dialog, compact refresh warning, stripped phase labels |
| M3.2 | `feat/citizen` (`37d5c04`, `e8a2225`) | `DONE` | Zero-dep `AxiomAudioPlugin`, centered M2.1 idle mic, action ordering, stale-response sequence guard, edited-transcript retranscription confirm, pinned header, live `gemini-3.1-flash-lite` E2E verified |
| M3.3 | `feat/citizen` (`e42d528`, `ba08c5f`) | `DONE` | Draft Review + Location + Explicit Submission, D-08 immutable snapshot & correction protection, double-tap lock, E05 conditional retry/replay/409, post-create storage-failure resilience, citizen-safe Result screen, 9 `CPH2661` screenshots verified |
| M3.4 | `develop` (`5b15d8f`) | `DONE` | PR #3 merged into `develop` (`5b15d8f`): My Tickets, Ticket Detail, Confirm & Dispute/Reopen via `allowed_citizen_transitions`, 409 & timeout reconciliation, 30+ ticket newest-first pagination, Back-overlay ref fix, citizen-only cleanup (`ADR-016`) |
| M4 | — | `OUT_OF_SCOPE` | Officer console (`O01–O13`) remains exclusively on the existing website (`ADR-016`). No `feat/officer` branch. |
| M5.1 | `feat/citizen-extensions` (`f7d3bf6`) | `DONE` | **E05 Offline Resilience & `C12` Access Recovery:** approved & verified on `CPH2661` (`GRV-00801`) |
| M5.2 | `develop` (`09ba927`) | `DONE` | PR #5 merged into `develop` (`09ba927`, incl. `7f07ed9` backend E05 capability-probe safety fix; 83/83 tests PASS, isolated `E05=OFF` drop-after-commit verified `grievances=801, work_orders=1`) |
| M6.1 | `feat/mobile-polish` (`e5b60b6`) | `DONE` | Comprehensive citizen UX audit ONLY (`docs/M6_UX_AUDIT.md`): 30-state `CPH2661` screenshot inventory (incl. `font_scale 1.3×`), 7 personas, measured taps, 20 P1–P3 findings |
| M6.2 | `feat/mobile-polish` (`1d99086`, `f9ca499`, `10da60e`) | `DONE_FOR_REVIEW` | All 8 `P1` findings (`UX-01`–`UX-08`) fixed + Part 8 E05 `OFF→ON` `originalAttemptProtected` duplicate guard (`91/91` tests PASS, prod leak scan clean, `CPH2661` before/after screenshots captured; `UX-06` device shot blocked by ColorOS `pm revoke`, unit test PASS) |
| M6.3 | `feat/mobile-polish` (`06420e3`, `e4d9398`, `5ef19b8`) | `DONE_FOR_REVIEW` | UX-09–UX-17 & pending submission safeguards; spot-checked on `CPH2661` (`docs/screenshots/m6.4/`) — plain privacy copy, crisp `8` badge ring, `e.g. Station Road` at `1.3×`, fail-closed `Outcome needs check` on real pending draft (`23:43`) |
| M6.4 | `feat/mobile-polish` (`5ef8966`) | `DONE_FOR_REVIEW` | `UX-18` (default complaint language = interface language until manually changed), `UX-19` (`800ms` offline-flicker debounce), `UX-20` (optional 6-tap voice → Draft Review shortcut, explicit submit preserved); **15/15 files, 106/106 tests PASS** |
| M7 | `feat/release-readiness` | `PARTIAL` | Automated (`106/106`), isolated E2E (`E01`+`E05`+`C12`), non-destructive `CPH2661` & logcat clean **PASS**; browser `/console` `BLOCKED` (Chrome DevTools off); human MR/HI/mixed STT, 30s+ handset mic soak, fresh-install permissions & cellular soak `NOT TESTED` — see [docs/M7_M8_TEST_REPORT.md](docs/M7_M8_TEST_REPORT.md) |
| M8 | `feat/release-readiness` | `READY_FOR_SIGNING` | GitHub Actions CI (`.github/workflows/ci.yml`), env-var `signingConfigs.release` (`android/app/build.gradle`), `.env.production.example`, `npm audit` = **0**, unsigned R8 APK (`1,228,629` B, `lintVitalRelease` clean, SHA-256 recorded); awaiting production HTTPS URLs & signing keystore |

## M6.3 citizen usability and pending submissions

- Retain proof of retry protection when a queued complaint is first sent after reconnecting. A failed capability check can be repeated without sending a complaint. Sending still requires a separate tap and a fresh check. Unprotected uncertain submissions remain blocked. After an ambiguous submission the review screen prevents a fresh submit.
- Simplified ticket updates, privacy copy and the action filter in English, Marathi and Hindi. Kept AI estimates labeled. Improved sheet focus, resolution choices, recording guidance, transcript language display, location examples and badge spacing. Omitted redundant summaries without changing the submitted data.
- **PASS** TypeScript, 103 automated tests, production build, scan for debug and officer-only strings, Android debug build with E01 and E05 enabled, APK signature and packaged web asset comparison.
- **PASS (browser, synthetic)** Chromium at 360 × 800, three compose languages at normal and simulated 130% text size, location placeholder fit, sheet focus wrap, microphone rationale, 31-second synthetic audio recording, stubbed English transcription and draft review. Automated tests simulate permanent permission denial and Settings navigation.
- **NOT TESTED in this run** Android handset installation, hardware microphone, real Settings redirect, live multilingual speech recognition, physical offline replay and live backend. No backend changes or merge.

## Tracked Outstanding Verification Follow-Ups (Not Yet Passed)

1. **Human Marathi, Hindi & mixed-language live speech STT (pending M3.2 physical test):** Live English synthetic spoken WAV passed via `gemini-3.1-flash-lite`; human multilingual speech remains `NOT TESTED`.
2. **Continuous voice recording for at least 30 seconds (pending M3.2 physical test):** Verified 3–5s live recordings; >=30s soak remains `NOT TESTED`.
3. **Permanent microphone permission denial & OS Settings redirect (pending M3.2 physical test):** ColorOS `CPH2661` blocks `adb shell pm revoke`; UI states covered by unit tests only (`NOT TESTED` on device).
4. **Physical-device E05 replay & lost-response recovery UI with `VITE_EXT_E05=true` (COMPLETED in M5.1):** Verified on `CPH2661` against isolated E05-enabled backend (`5056`) via drop-after-commit fault proxy (`5055`): `POST /api/grievances` committed `GRV-00801` (`201`) → dropped socket → `am force-stop` + relaunch → `Pending submissions` (`Outcome needs check`) → `Retry safely` (`200 replayed: true`) → `Recover access` (`200` rotated token, persisted + verified `GET /api/grievances/GRV-00801`) → `grievances=801`, `work_orders=1`, `idempotency_keys=1`, `grievance_drafts=0`, logcat sensitive hits=`0`. Auto-submit on reconnect intentionally deferred until post-review.
5. **Development dependency advisory remediation (`COMPLETED` in `af7fcde`):** Upgraded `jsdom` to `^28.1.0` (pulls patched `parse5 >= 8.1.1`, resolving `GHSA-wp8c-jm64-5g84`). Both `npm audit` and `npm audit --omit=dev` now report **0 vulnerabilities** (`106/106` tests PASS).
6. **Network connectivity detection during USB reconnection (`MITIGATED` in M6.4 `5ef8966`):** `subscribeNetworkState()` debounces transient offline flickers by `800ms` while emitting online transitions immediately (unit-tested; real USB/cellular handoff soak pending M7).
7. **Real browser console UI verification of mobile-created complaints (`BLOCKED` in this run):** Isolated synthetic `GRV-00801` returned `201` on port `5055`; browser subagent returned `BLOCKED` because Chrome remote debugging (`DevToolsActivePort`) is not enabled on this host.
8. **Localized `StatusBadge` / `Priority` labels inside Marathi/Hindi views (`COMPLETED` in M6.2 `f9ca499`):** Verified in EN/MR/HI on `CPH2661` (`08-detail-resolution-question-mr.png`, `09-detail-resolution-question-hi.png`).
9. **Fresh-install `UX-06` mic rationale visual screenshot on `CPH2661` (`NOT TESTED` on device; unit test `PASS`):** ColorOS blocks `adb shell pm revoke` (`REVOKE_EXIT=255`, `USER_SET`); verify visually during M6.4 / M7 on a clean install.
10. **`origin/main` divergence check (M6.2 Part 1):** `origin/main` (`e543989`) contains only 2 merge commits ahead of `5b15d8f` (`d0c27af` PR #2 and `e543989` PR #4 by Gaurang) — zero independent code commits on `main`; 37-file clean diff against `origin/develop` (`09ba927`, M5 PR #5). `main` left untouched.

## M3.4 Verification Summary

- **Automated & Build:**
  - `npm run typecheck`: `PASS` (0 errors)
  - `npm test`: `PASS` (10 files, **54/54 tests** — includes M3.4 `allowed_citizen_transitions` fail-closed matrix, null `category_id`/`department_id`, backend-only Timeline, search/filter, manual lookup `401`/`404`/valid + origin isolation, confirm + dispute/reopen + local removal, `409` + ambiguous-timeout GET reconciliation, Back navigation)
  - `npm run build` (production): `PASS` (`401.43 kB`, `PROD_LEAK=False`)
  - `npm run cap:debug` + `gradlew.bat assembleDebug`: `PASS` (`BUILD SUCCESSFUL in 14s`, `app-debug.apk` `5,028,108` bytes)
- **Physical Android Device (`CPH2661` / `f709a472` vs isolated `127.0.0.1:5055`):**
  - APK install (`adb install -r`): `PASS` (`Success`)
  - My Tickets search & status filter chips (`01-my-tickets.png`, `02-my-tickets-filtered.png`): `PASS` (`5` → `6` tickets synced)
  - Manual triage restricted detail (`03-detail-triage-restricted.png`, `GRV-00809`): `PASS` (`Officer review`, no Confirm/Dispute buttons, backend-only Timeline)
  - Manual lookup invalid token rejected (`04-manual-lookup-error.png`): `PASS` (masked input, honest `401`, zero token echoed)
  - Full citizen lifecycle (`GRV-00811`): create → review → submit → isolated officer resolve → Refresh (`05-detail-awaiting-confirm.png`) → Confirm → `Closed` (`06-detail-confirmed-closed.png`, Confirm hidden, Reopen only) → Dispute/Reopen sheet (`07-dispute-reopen-sheet.png`) → `In Progress` (`08-detail-reopened.png`): `PASS`
  - Persisted isolated backend verification (`GET /api/grievances/GRV-00811`): `PASS` (`status="In Progress"`, `disputed=1`, `citizen_feedback="Disputed: Leak started again near platform gate."`)
  - Marathi & Hindi layouts (`09-my-tickets-marathi.png`, `10-detail-hindi.png`): `PASS` (`scrollW=354 clientW=354`, localized Devanagari dates)
  - Logcat sensitive-data check (`logcatLength=0`, `logcatSensitiveLeak=false`): `PASS`
  - Backend repo `git status` & PID `33704` (`127.0.0.1:5050`): untouched (`PASS`)

## M5.2 E01 Dynamic Intake Schema, Citizen Supplement & Extension Guardrails Verification

- **Automated & Build:**
  - `npm run typecheck`: `PASS` (0 errors)
  - `npm test`: `PASS` (12 files, **82/82 tests** — includes 13 new M5.2 tests covering `text`/`integer`/`boolean`/`enum`/unknown defs, `0` & `false` preservation, empty/manual-triage/disabled/503/401/timeout, partial & invalid HTTP `200`, double-tap lock, policy change `V2->V3`, E01+E05 header isolation, EN/MR/HI manual-send wording, E05 mismatch guard, and E02/E03/E04/E06/E07 guardrails)
  - `npm run build` (prod): `PASS` (`458.02 kB`; leak scan confirmed zero `hotspots`, `policies/activate`, `clock/advance`, `security-events`, `/tasks`, `/api/governance/drafts`, or officer/dev leaks — only defensive lowercase `x-officer-token` key in `redact.ts`)
  - `gradlew.bat assembleDebug` (`VITE_EXT_E01=true`, `VITE_EXT_E05=true`): `PASS` (`BUILD SUCCESSFUL in 15s`)
- **Isolated Backend Integration (`127.0.0.1:5055`, `V2-SYNTH-E01`):**
  - `GET /api/governance/intake/schema?category_id=C001`: `200 V2-SYNTH-E01` (4 field types) — `PASS`
  - Wrong `X-Ticket-Token` on `/supplement`: `401` — `PASS`
  - Partial/invalid `HTTP 200` (`houses_count: 0`, `blocks_road: false`, `urgency_level: 'bad'`): returned `missing: ['landmark_detail']`, `invalid: ['urgency_level']`, `gaps: [...]` — `PASS`
  - Complete follow-up omitting `houses_count` & `blocks_road`: preserved `0` & `False`, returned `gaps: []` — `PASS`
- **Physical Android Device (`CPH2661` / `f709a472`, `VITE_EXT_E01=true` + `VITE_EXT_E05=true`):**
  - Replay clean card with zero stale error hint (`00-replay-clean-no-stale-hint.png`, `GRV-00802`) + Result screen `Recover access` flow: `PASS`
  - Fixed `BottomSheet.tsx` `onCloseRef` focus-steal bug found live when typing into dynamic sheet inputs (`PASS` after rebuild)
  - Ticket detail `Add details` (`01-detail-add-details.png`) & 4-type dynamic form (`02-dynamic-form.png`): `PASS`
  - Out-of-range integer validation `99 > 25` (`03-range-validation.png`): `PASS`
  - Partial `HTTP 200` (`0` + `No`, missing text/enum) (`04-partial-http-200.png`): `PASS`
  - Complete `HTTP 200` (`Platform Gate 2`, `0`, `No`, `medium`) (`05-supplement-success.png`) + persisted DB `answers_json: { houses_count: 0, blocks_road: false, landmark_detail: "Platform Gate 2", urgency_level: "medium" }`, `missing_fields_json: []`: `PASS`
  - Marathi localized dynamic form (`06-dynamic-form-marathi.png`): `PASS`
  - Logcat sensitive-data check (`Sensitive logcat hits: 0`): `PASS`
  - Backend repo `git status` & PID `33704` (`127.0.0.1:5050`): untouched (`PASS`)

## M3.3 Verification Summary

- **Automated & Build:**
  - `npm run typecheck`: `PASS` (0 errors)
  - `npm test`: `PASS` (9 files, **48/48 tests**)
  - `npm run build` (production): `PASS` (`PROD_LEAK=False`)
  - `npm run cap:debug` + `gradlew.bat assembleDebug`: `PASS`
- **Isolated Backend Integration (`127.0.0.1:5055`, stub classifier, synthetic data):**
  - `D08_PERSISTED`: `PASS` (`GRV-00806`, persisted `normalized_text="A water pipeline is leaking near Railway Station."`, `broad_location_locality="Railway Station"`, `broad_location_taluka="Haveli"`, stale streetlight summary replaced)
  - `E05_REPLAY`: `PASS` (`HTTP 200`, `replayed: true`, same `GRV-00806`, no `access_token`)
  - `E05_CONFLICT_409`: `PASS` (`HTTP 409` when reusing key with different payload)
  - `MANUAL_TRIAGE_NULL`: `PASS` (`GRV-00807`, `triage_pending: true`, `category: null`, `department: null`)
- **Physical Android Device (`CPH2661` / `f709a472`):**
  - APK install (`adb install -r`): `PASS` (`Success`)
  - Centered idle mic (`01-voice-idle-centered.png`, `96×96` px): `PASS`
  - Draft review & D-08 live correction (`02-draft-review.png`, `03-draft-edited-location.png`): `PASS` (polished to hide internal `direct` badge)
  - Disconnected failure warning (`04-submission-failure.png`): `PASS` (honest ambiguous timeout warning)
  - Confirmed ticket submission (`05-submission-success.png`, `GRV-00808`, corrected summary, zero token shown): `PASS` (polished scroll-to-top on step transition)
  - Manual triage result (`06-manual-triage-result.png`, `GRV-00809`, `Officer review`, null category/dept): `PASS`
  - Updated Home (`07-updated-home.png`, badge updated to `4`): `PASS`
  - Marathi & Hindi review screens (`08-review-marathi.png`, `09-review-hindi.png`, `scrollW=354 clientW=354`): `PASS`
  - Logcat sensitive-data check (`logcatLength=0`, `logcatSensitiveLeak=false`): `PASS`
  - Backend repo `git status` & PID `33704` (`127.0.0.1:5050`): untouched (`PASS`)

## M5.2 E01 Dynamic Intake Schema, Citizen Supplement & Extension Guardrails Verification

- **Automated & Build:**
  - `npm run typecheck`: `PASS` (0 errors)
  - `npm test`: `PASS` (12 files, **82/82 tests** — includes 13 new M5.2 tests covering `text`/`integer`/`boolean`/`enum`/unknown defs, `0` & `false` preservation, empty/manual-triage/disabled/503/401/timeout, partial & invalid HTTP `200`, double-tap lock, policy change `V2->V3`, E01+E05 header isolation, EN/MR/HI manual-send wording, E05 mismatch guard, and E02/E03/E04/E06/E07 guardrails)
  - `npm run build` (prod): `PASS` (`458.02 kB`; leak scan confirmed zero `hotspots`, `policies/activate`, `clock/advance`, `security-events`, `/tasks`, `/api/governance/drafts`, or officer/dev leaks — only defensive lowercase `x-officer-token` key in `redact.ts`)
  - `gradlew.bat assembleDebug` (`VITE_EXT_E01=true`, `VITE_EXT_E05=true`): `PASS` (`BUILD SUCCESSFUL in 15s`)
- **Isolated Backend Integration (`127.0.0.1:5055`, `V2-SYNTH-E01`):**
  - `GET /api/governance/intake/schema?category_id=C001`: `200 V2-SYNTH-E01` (4 field types) — `PASS`
  - Wrong `X-Ticket-Token` on `/supplement`: `401` — `PASS`
  - Partial/invalid `HTTP 200` (`houses_count: 0`, `blocks_road: false`, `urgency_level: 'bad'`): returned `missing: ['landmark_detail']`, `invalid: ['urgency_level']`, `gaps: [...]` — `PASS`
  - Complete follow-up omitting `houses_count` & `blocks_road`: preserved `0` & `False`, returned `gaps: []` — `PASS`
- **Physical Android Device (`CPH2661` / `f709a472`, `VITE_EXT_E01=true` + `VITE_EXT_E05=true`):**
  - Replay clean card with zero stale error hint (`00-replay-clean-no-stale-hint.png`, `GRV-00802`) + Result screen `Recover access` flow: `PASS`
  - Fixed `BottomSheet.tsx` `onCloseRef` focus-steal bug found live when typing into dynamic sheet inputs (`PASS` after rebuild)
  - Ticket detail `Add details` (`01-detail-add-details.png`) & 4-type dynamic form (`02-dynamic-form.png`): `PASS`
  - Out-of-range integer validation `99 > 25` (`03-range-validation.png`): `PASS`
  - Partial `HTTP 200` (`0` + `No`, missing text/enum) (`04-partial-http-200.png`): `PASS`
  - Complete `HTTP 200` (`Platform Gate 2`, `0`, `No`, `medium`) (`05-supplement-success.png`) + persisted DB `answers_json: { houses_count: 0, blocks_road: false, landmark_detail: "Platform Gate 2", urgency_level: "medium" }`, `missing_fields_json: []`: `PASS`
  - Marathi localized dynamic form (`06-dynamic-form-marathi.png`): `PASS`
  - Logcat sensitive-data check (`Sensitive logcat hits: 0`): `PASS`
  - Backend repo `git status` & PID `33704` (`127.0.0.1:5050`): untouched (`PASS`)

## M3.1 Follow-Up Verification Summary (`aceec83`)

- **Fixed & Verified:**
  - Real cold-start race condition in `src/storage/secureStorage.ts` fixed via shared `initPromise` (previously concurrent calls saw `memory-only`). Verified `Saved securely on this device.` on `More`, `Draft saved securely on this device.` on `Compose`, and `GRV-00804` / `GRV-00805` loaded on cold start.
  - Compact `NotificationBanner` warning on refresh failure preserving any successfully loaded tickets (`Promise.allSettled`).
  - Connected / disconnected (`adb reverse` removed) / reconnected (`Retry safely` cleared warning and reloaded tickets) verified on `CPH2661`.
  - Unsent-draft `ConfirmDialog` now offers `Continue editing`, `Keep draft & go back`, and `Discard draft`; fixed Back overlay re-registration bug when choosing `Continue editing`.
  - Encrypted draft survived real Android `am force-stop` + relaunch on `CPH2661`.
  - `Clear draft` scrolled bottom clearance above `BottomNav`: `33 px`.
  - Stripped all `M3.x` phase strings and dev-tool labels from production JS bundle (`PROD_LEAK=False`).

## M3.2 Verification Summary

- **Automated:**
  - `npm run typecheck`: `PASS` (0 errors)
  - `npm test`: `PASS` (8 files, **39/39 tests** — includes 5 new M3.2 voice tests + Keystore concurrency test)
  - `npm run build` (production): `PASS` (`335.74 kB`, `PROD_LEAK=False` — zero `M3.x`, dev labels, or provider env var names)
  - `npm run cap:debug` + `gradlew.bat assembleDebug`: `PASS` (`BUILD SUCCESSFUL in 13s`, compiled `AxiomAudioPlugin.java`)
- **Physical Android Device (`CPH2661` / `f709a472`):**
  - Voice idle & pre-prompt microphone rationale (`01-voice-idle.png`, `02-mic-rationale.png`): `PASS`
  - Real OS `RECORD_AUDIO` granted (`USER_SET`), native `MediaRecorder` recording (`03-recording.png`, `00:03 / 02:00`): `PASS`
  - Recorded `.m4a` (`audio/mp4`, 33,693 bytes for 5s, mode `-rw-------` in app-private `cache/axiom_voice/`): `PASS`
  - Native `MediaPlayer` play/pause (`04-recorded-playback.png`): `PASS`
  - Delete removes temp `.m4a` file completely (`cache/axiom_voice/` empty): `PASS`
  - Android Back during recording stops & preserves audio safely: `PASS`
  - App backgrounding (`KEYCODE_HOME`) during recording stops, releases mic, shows interruption banner: `PASS`
  - Voice ↔ Text switch preserves typed draft text: `PASS`
  - No-key isolated server (`5055`) honest `HTTP 400` warning above `Retry safely`, preserving audio with zero synthetic transcript (`05-error-recovery.png`): `PASS`
  - Live Gemini `gemini-3.1-flash-lite` transcription E2E (`synth_en_complaint.wav` via `FileUploadControl` → native `CapacitorHttp` multipart → `POST /api/intake` on temporary isolated `5056` → `Review transcript` → `Use this text in complaint` auto-filled `Station Road`, zero auto-submit) (`07-transcription-loading.png`, `08-live-transcription-success.png`): `PASS`
  - Marathi Voice UI Devanagari layout (`06-voice-marathi.png`, `354px`, `scrollW=354 clientW=354`): `PASS`
  - Logcat sensitive-data check (`logcatLength=0`, `logcatHasSensitiveLeak=false`): `PASS`
  - Live human Marathi/Hindi/mixed speech & ~30s recording soak: `NOT TESTED`
  - Backend repo `git status` & PID `33704` (`127.0.0.1:5050`): untouched (`PASS`)

## M5.2 E01 Dynamic Intake Schema, Citizen Supplement & Extension Guardrails Verification

- **Automated & Build:**
  - `npm run typecheck`: `PASS` (0 errors)
  - `npm test`: `PASS` (12 files, **82/82 tests** — includes 13 new M5.2 tests covering `text`/`integer`/`boolean`/`enum`/unknown defs, `0` & `false` preservation, empty/manual-triage/disabled/503/401/timeout, partial & invalid HTTP `200`, double-tap lock, policy change `V2->V3`, E01+E05 header isolation, EN/MR/HI manual-send wording, E05 mismatch guard, and E02/E03/E04/E06/E07 guardrails)
  - `npm run build` (prod): `PASS` (`458.02 kB`; leak scan confirmed zero `hotspots`, `policies/activate`, `clock/advance`, `security-events`, `/tasks`, `/api/governance/drafts`, or officer/dev leaks — only defensive lowercase `x-officer-token` key in `redact.ts`)
  - `gradlew.bat assembleDebug` (`VITE_EXT_E01=true`, `VITE_EXT_E05=true`): `PASS` (`BUILD SUCCESSFUL in 15s`)
- **Isolated Backend Integration (`127.0.0.1:5055`, `V2-SYNTH-E01`):**
  - `GET /api/governance/intake/schema?category_id=C001`: `200 V2-SYNTH-E01` (4 field types) — `PASS`
  - Wrong `X-Ticket-Token` on `/supplement`: `401` — `PASS`
  - Partial/invalid `HTTP 200` (`houses_count: 0`, `blocks_road: false`, `urgency_level: 'bad'`): returned `missing: ['landmark_detail']`, `invalid: ['urgency_level']`, `gaps: [...]` — `PASS`
  - Complete follow-up omitting `houses_count` & `blocks_road`: preserved `0` & `False`, returned `gaps: []` — `PASS`
- **Physical Android Device (`CPH2661` / `f709a472`, `VITE_EXT_E01=true` + `VITE_EXT_E05=true`):**
  - Replay clean card with zero stale error hint (`00-replay-clean-no-stale-hint.png`, `GRV-00802`) + Result screen `Recover access` flow: `PASS`
  - Fixed `BottomSheet.tsx` `onCloseRef` focus-steal bug found live when typing into dynamic sheet inputs (`PASS` after rebuild)
  - Ticket detail `Add details` (`01-detail-add-details.png`) & 4-type dynamic form (`02-dynamic-form.png`): `PASS`
  - Out-of-range integer validation `99 > 25` (`03-range-validation.png`): `PASS`
  - Partial `HTTP 200` (`0` + `No`, missing text/enum) (`04-partial-http-200.png`): `PASS`
  - Complete `HTTP 200` (`Platform Gate 2`, `0`, `No`, `medium`) (`05-supplement-success.png`) + persisted DB `answers_json: { houses_count: 0, blocks_road: false, landmark_detail: "Platform Gate 2", urgency_level: "medium" }`, `missing_fields_json: []`: `PASS`
  - Marathi localized dynamic form (`06-dynamic-form-marathi.png`): `PASS`
  - Logcat sensitive-data check (`Sensitive logcat hits: 0`): `PASS`
  - Backend repo `git status` & PID `33704` (`127.0.0.1:5050`): untouched (`PASS`)

## Final M3 Stabilization Audit

- **30-ticket credential retention & 25-ticket limit defect caught & fixed:**
  - `saveTicketToken()` already retained **all 30** tokens in storage without silently deleting older credentials.
  - **Defect caught:** `CitizenApp.tsx` previously called `savedTicketIds.slice(0, 25)` on the ascending-sorted list from `listSavedTicketIds()`, which silently hid the 5 **newest** tickets (`GRV-00026`–`GRV-00030`) from `Home` and `My Tickets`.
  - **Fix:** Added numeric-aware `sortTicketIdsNewestFirst()` in `src/citizen/ticketHelpers.ts`, fetched the newest 25 first, and added `Load older tickets (N)` pagination in `MyTicketsScreen.tsx` so all 30+ saved tickets remain accessible while zero tokens are ever silently deleted.
- **Back-button overlay race caught & fixed:**
  - `CitizenApp.tsx` previously listed `submitting` and `detailMutating` in the `registerOverlay()` dependency array, creating a brief race window after failed mutations where Android Back could read a stale closure or miss the overlay. Fixed by checking `submitInFlightRef.current` / `ticketMutationRef.current` directly inside the callback.
- **C12 access recovery:** Explicitly preserved as a tracked **M5 E05** follow-up (`recoverTicketAccess()` API method ready; citizen recovery UI deferred to M5 E05).
- **Compatibility with `origin/develop` (`708539c`):** Clean fast-forward base (`0` behind, no merge conflicts).

## M5.1 E05 Offline Resilience & C12 Recovery Verification Summary

- **Automated & Build:**
  - `npm run typecheck`: `PASS` (0 errors)
  - `npm test`: `PASS` (11 files, **69/69 tests** — includes 14 new M5.1 E05/C12 tests covering restart normalization, origin isolation, zero server `/drafts` calls, `409` conflict, offline non-downgrade, concurrency locks, non-rotating replay/recovery, `403`/`404`/`503`/interrupted/storage-failure recovery preservation, safe vs risky discard warnings, and EN/MR/HI localization)
  - `npm run build` (prod): `PASS` (`433.24 kB`; leak scan confirmed zero `/api/governance/drafts`, zero officer/dev/provider leaks — only defensive lowercase `x-officer-token` key in `redact.ts`)
  - `gradlew.bat assembleDebug` (`VITE_EXT_E05=true`): `PASS`
- **Physical Android Device (`CPH2661` / `f709a472` vs isolated E05 backend `5056` + fault proxy `5055`):**
  - Leftover M3.3 Keystore pending item survival + risky discard confirmation dialog (`01-existing-pending-loaded.png`, `02-risky-discard-dialog.png`): `PASS`
  - Pre-send disconnect (`03-presend-disconnect.png`): `PASS` (`grievances=800`, `idempotency_keys=0`, honest warning + `Retry safely`)
  - Lost response after commit (`POST /api/grievances` upstream `201`, socket dropped by proxy for `GRV-00801`): `PASS`
  - `am force-stop` + relaunch → compact Home banner (`05-home-pending-banner.png`) + `More` badge (`05b-more-pending-badge.png`) + `Pending submissions` (`06-pending-after-forcestop.png`): `PASS`
  - `Retry safely` → `HTTP 200 replayed: true` (`GRV-00801`, no token, no duplicate) → `Restore access needed` (`07-replayed-needs-recovery.png`): `PASS` *(fixed post-screenshot stale `lastErrorKind` hint clear on replay)*
  - `Recover access` → `POST /api/governance/recover` (`200`, rotated token) → persisted in Keystore → verified `GET /api/grievances/GRV-00801` (`200`) → pending record cleared → opened `GRV-00801` detail (`08-recovered-ticket-detail.png`, badge `6 -> 7`): `PASS`
  - Duplicate prevention DB audit (`e05_db_stats.py`): `PASS` (`grievances=801` [+1], `work_orders=1` [0 duplicates], `idempotency_keys=1`, `grievance_drafts=0`)
  - Negative backend E05 checks (`5056`, separate synthetic key `GRV-00803`): `409` conflict, `403` invalid nonce, `200` replay (`has_token=False`), `200` rotated recover (`OLD_TOKEN=401`, `NEW_TOKEN=200`): `PASS`
  - Logcat sensitive-data check (`Sensitive logcat hits: 0`): `PASS`
  - Backend repo `git status` & PID `33704` (`127.0.0.1:5050`): untouched (`PASS`)

## M5.2 E01 Dynamic Intake Schema, Citizen Supplement & Extension Guardrails Verification

- **Automated & Build:**
  - `npm run typecheck`: `PASS` (0 errors)
  - `npm test`: `PASS` (12 files, **82/82 tests** — includes 13 new M5.2 tests covering `text`/`integer`/`boolean`/`enum`/unknown defs, `0` & `false` preservation, empty/manual-triage/disabled/503/401/timeout, partial & invalid HTTP `200`, double-tap lock, policy change `V2->V3`, E01+E05 header isolation, EN/MR/HI manual-send wording, E05 mismatch guard, and E02/E03/E04/E06/E07 guardrails)
  - `npm run build` (prod): `PASS` (`458.02 kB`; leak scan confirmed zero `hotspots`, `policies/activate`, `clock/advance`, `security-events`, `/tasks`, `/api/governance/drafts`, or officer/dev leaks — only defensive lowercase `x-officer-token` key in `redact.ts`)
  - `gradlew.bat assembleDebug` (`VITE_EXT_E01=true`, `VITE_EXT_E05=true`): `PASS` (`BUILD SUCCESSFUL in 15s`)
- **Isolated Backend Integration (`127.0.0.1:5055`, `V2-SYNTH-E01`):**
  - `GET /api/governance/intake/schema?category_id=C001`: `200 V2-SYNTH-E01` (4 field types) — `PASS`
  - Wrong `X-Ticket-Token` on `/supplement`: `401` — `PASS`
  - Partial/invalid `HTTP 200` (`houses_count: 0`, `blocks_road: false`, `urgency_level: 'bad'`): returned `missing: ['landmark_detail']`, `invalid: ['urgency_level']`, `gaps: [...]` — `PASS`
  - Complete follow-up omitting `houses_count` & `blocks_road`: preserved `0` & `False`, returned `gaps: []` — `PASS`
- **Physical Android Device (`CPH2661` / `f709a472`, `VITE_EXT_E01=true` + `VITE_EXT_E05=true`):**
  - Replay clean card with zero stale error hint (`00-replay-clean-no-stale-hint.png`, `GRV-00802`) + Result screen `Recover access` flow: `PASS`
  - Fixed `BottomSheet.tsx` `onCloseRef` focus-steal bug found live when typing into dynamic sheet inputs (`PASS` after rebuild)
  - Ticket detail `Add details` (`01-detail-add-details.png`) & 4-type dynamic form (`02-dynamic-form.png`): `PASS`
  - Out-of-range integer validation `99 > 25` (`03-range-validation.png`): `PASS`
  - Partial `HTTP 200` (`0` + `No`, missing text/enum) (`04-partial-http-200.png`): `PASS`
  - Complete `HTTP 200` (`Platform Gate 2`, `0`, `No`, `medium`) (`05-supplement-success.png`) + persisted DB `answers_json: { houses_count: 0, blocks_road: false, landmark_detail: "Platform Gate 2", urgency_level: "medium" }`, `missing_fields_json: []`: `PASS`
  - Marathi localized dynamic form (`06-dynamic-form-marathi.png`): `PASS`
  - Logcat sensitive-data check (`Sensitive logcat hits: 0`): `PASS`
  - Backend repo `git status` & PID `33704` (`127.0.0.1:5050`): untouched (`PASS`)

## Vaani Call, Media Removal & Glass Styling (2026-12-31, `feat/vaani-call-glass`)

- Live voice call with Vaani, using the website's call service (ADR-024).
- Citizens can remove a photo or video already saved on a ticket.
- Glass surfaces with unchanged brand colors (ADR-025).
- Typecheck, 136 tests, unsigned release build, CI leak terms, `npm audit`: `PASS`.
- `NOT TESTED`: filing a real complaint by voice on the phone, spoken Marathi and Hindi, loudspeaker echo, removing a photo on the phone. See `docs/M7_M8_TEST_REPORT.md` section 5.

- Call screen redesigned like a phone call, with output switching and call sounds (ADR-026): 138 tests `PASS`; Bluetooth, wired and proximity `NOT TESTED`.
- Workflow that builds an APK and publishes it to GitHub Releases (ADR-027). Both build paths `PASS` locally; demo path run on GitHub, signed production path `NOT TESTED` there.
