# AXIOM ZERO Mobile — M7 & M8 Release-Readiness Report

- **Branch:** `feat/release-readiness` (branched from consolidated `main` `087be5b`)
- **Scope:** Citizen-only Android application (`ADR-016`), feature-frozen. Zero backend edits, zero new features, zero architectural redesigns.
- **Unsigned Release Artifact:** `android/app/build/outputs/apk/release/app-release-unsigned.apk`
  - **Size:** `1,228,629` bytes
  - **SHA-256:** `25C37CF0972CE7215D51BE0DB9A93E2FC772E2E5B980AC648D38BFA522C90A88`
  - **Built with:** `VITE_API_BASE_URL=https://api.example.invalid`, `VITE_ALLOWED_ORIGINS=https://api.example.invalid`, `VITE_EXT_E01=true`, `VITE_EXT_E05=true`, R8 `minifyEnabled true`, `lintVitalRelease` clean.

---

## 1. Repository & Maintenance Improvements Completed

| Change | File(s) | Status |
| --- | --- | --- |
| GitHub Actions CI workflow (typecheck, Vitest, `npm audit --audit-level=high`, prod build + forbidden-term leak scan, unsigned R8 Android release check) | `.github/workflows/ci.yml` | `PASS` (committed, will run on PR) |
| Safe env-var-driven release signing config (`AXIOM_RELEASE_STORE_FILE`, `AXIOM_RELEASE_STORE_PASSWORD`, `AXIOM_RELEASE_KEY_ALIAS`, `AXIOM_RELEASE_KEY_PASSWORD`) — gracefully builds unsigned when unset | `android/app/build.gradle` | `PASS` (verified via unsigned `assembleRelease`) |
| Production environment template (no secrets, placeholder HTTPS origin) | `.env.production.example` | `PASS` |
| Extra secret ignore rules (`.env.production`, `*.p12`) | `.gitignore` | `PASS` |
| Updated README reflecting `main` consolidation (`087be5b`), CI, `106` tests, `0` vulns, and signing commands | `README.md` | `PASS` |

---

## 2. Verification Matrix (Honest Status)

| Category | Check | Result | Evidence / Notes |
| --- | --- | --- | --- |
| Automated | `npm run typecheck` | `PASS` | 0 strict TypeScript errors |
| Automated | `npm test` | `PASS` | **15/15 files, 106/106 tests** (incl. M6.2–M6.4, E01, E05 `OFF→ON`, C12) |
| Security | `npm audit --audit-level=high` & `--omit=dev` | `PASS` | **0 vulnerabilities** (`jsdom@^28.1.0` / patched `parse5`) |
| Security | Production web bundle leak scan | `PASS` | Zero officer/dev/debug/extension leaks (only defensive lowercase `x-officer-token` in `src/security/redact.ts`) |
| Build | Unsigned R8 `assembleRelease` + `lintVitalRelease` | `PASS` | `1,228,629` B, SHA-256 above, `AxiomAudioPlugin` `@PluginMethod` entries preserved in `seeds.txt` |
| Integration | Isolated M7 E2E backend suite (`E01=ON`, `E05=ON`) | `PASS` | `meta`, `D-08` submit `201`, missing/wrong token `401`, citizen-safe GET, `E05` replay `200` (no token), `409` conflict, `C12` recover `403`/`200` token rotation, `confirm`→`Closed`, `dispute`→`In Progress`, `E01` schema+supplement preserving `0`/`false`, DB `grievances=801, work_orders=2, idempotency_keys=1` |
| Integration | Backend `E05 OFF→ON` duplicate-retry guard | `PASS` | Naive retry duplicated (`802/2`); fixed client fails closed (`E05_ORIGIN_UNPROTECTED`, zero POST, `801/1`) |
| Device (`CPH2661`) | Non-destructive M6.3/M6.4 checks & logcat scan | `PASS` | Debug APK installed, saved draft & pending item preserved, `logcat` sensitive hits `0`, `font_scale 1.0` restored (`docs/screenshots/m6.4/`) |
| Device (`CPH2661`) | Earlier full citizen lifecycle + E01 + E05 + Marathi/Hindi | `PASS` | Verified in M3.4, M5.1, M5.2, and M6.2 (`docs/screenshots/m3.4/`, `m5.1/`, `m5.2/`, `m6.2/`) |
| Voice STT | Live English synthetic WAV (`gemini-3.1-flash-lite`) | `PASS` | Verified in M3.2; backend `.env` confirms `GEMINI_API_KEY` present (`SARVAM_API_KEY` absent) |
| Voice STT | Real human **Marathi, Hindi & mixed-language** speech | `NOT TESTED` | Requires real human speech recordings on device against live STT backend |
| Voice Mic | Continuous **30s+ handset recording** soak | `NOT TESTED` | Only 31s synthetic browser recording passed so far; physical mic soak pending |
| Permissions | Fresh-install `UX-06` mic rationale & permanent denial → Settings | `NOT TESTED` | ColorOS rejects `adb shell pm revoke` (`REVOKE_EXIT=255`, `USER_SET`); unit tests `PASS` |
| Cross-Platform | Visual browser `/console` check of mobile complaint | `BLOCKED` | Chrome remote debugging (`DevToolsActivePort`) unavailable on this host |
| Network | Real flaky cellular / non-USB soak | `NOT TESTED` | Requires field testing outside USB `adb reverse` |
| Release M8 | Approved production HTTPS backend URL | `BLOCKED` | Owner must supply final HTTPS domain (`VITE_API_BASE_URL` / `VITE_ALLOWED_ORIGINS`) |
| Release M8 | Production release signing keystore + signed APK | `BLOCKED` | No `.jks`/`.keystore` exists locally; must be generated & backed up outside Git by project owner, then run clean-install & upgrade verification |

---

## 3. Environment Preservation

- **Backend repository (`agentic-ai-grievance-demo`):** untouched (only pre-existing untracked `AXIOM-ZERO-Branching-Runbook.md` and `docs/ANDROID_API_SPEC.md`).
- **Existing server (`127.0.0.1:5050`, PID `33704`):** untouched.
- **Connected device (`CPH2661` / `f709a472`):** existing draft and pending record preserved untouched.
- **Public release:** **NOT published** (awaiting final owner approval, production HTTPS domain, keystore signing, and human M7 checks).

---

## 4. Camera Feature & E2E Pass (2026-12-31, `feat/camera-media`)

Tested against an isolated copy of backend `extensions` (`ea5fdbb`) on port `5056`: SQLite, local embeddings, `E01`/`E05` on, no Langfuse, Qdrant, or shared Postgres. All data synthetic.

| Check | Result | Notes |
| --- | --- | --- |
| `npm run typecheck`, `npm test`, `npm audit` | `PASS` | 16 files, 125 tests, 0 vulnerabilities |
| API lifecycle (submit, replay, `409`, recover, confirm, dispute, media, wrong token, size limit) | `PASS` | 21/21 checks |
| Photo + video flow in desktop Chrome (compose, review, submit, ticket detail) | `PASS` | 6.7 MB photo sent as 1.6 MB; GPS EXIF confirmed removed; orientation correct |
| Production bundle leak scan and unsigned R8 `assembleRelease` | `PASS` | 1.85 MB with Media3 (1.23 MB before) |
| Production bundle over local HTTPS, desktop Chrome, photo + video ticket | `PASS` | Self-signed certificate, isolated backend; not a real deployment |
| Officer `/console` renders a ticket created on the phone | `PASS` | Headless Chrome, `GRV-00806` |
| Officer `/console` shows citizen photos and videos | `FAIL` | Website `extensions` `1316bc7` adds a panel, but its extension loader removes it. Fix proposed in the website repository (`fix/console-citizen-media`); `PASS` on a local copy with it |
| Switching app language keeps recent activity on screen (`CPH2661`) | `PASS` | Fixed: each switch reloaded every ticket and blanked the list |
| PR #9 Android CI job | `FAIL` | `setup-android@v3` requests the removed `tools` package; fix committed, not yet run in CI |
| Shared backend on `127.0.0.1:5050` | `FAIL` | Its Postgres and Qdrant hosts are unreachable from this PC; `/api/meta` returns `500` |
| Photo capture and upload on `CPH2661` | `PASS` | `GRV-00803`; server copy has no EXIF; temporary file deleted |
| 30 s video capture, compression and upload on `CPH2661` | `PASS` | `GRV-00806`; 10.76 MB to 8.8 MB in about 6 s; H.264 720p, decodes cleanly. Earlier failures were a bug: `PluginCall.getLong` returned a limit of `0` |
| Location removed from recorded video | `NOT TESTED` | None in the uploaded file, but it is unknown whether the original had one |
| Lost reply after the server saved the complaint, then force-stop | `PASS` | Fault-injecting proxy over USB; retry and access recovery worked, 1 row on server |
| Force-stop while the reply is pending | `PASS` | Same method, 1 row on server |
| Server unreachable during submit | `PASS` | Failed at first (ADR-022), passed after the fix: 0 rows while down, 1 after retry |
| Ticket list: latest update, and tickets kept when a refresh fails | `PASS` | Fixed: the list showed the oldest update, and dropped tickets that failed to refresh |
| Latest website code (`extensions` `ea5fdbb`) with a fresh local database | `PASS` | 21/21 API checks. With `gemini-embedding-001` on the free tier the history cannot be indexed and every complaint is held for manual triage; the local index works |
| Text in Gujarati, Tamil, Bengali, Urdu, Spanish and Minglish translated by live AI | `PASS` | One sentence each, text only; the backend's language label was often wrong (ADR-023) |
| Debug build over Wi-Fi to a LAN backend, no USB | `PASS` | Intake checked by script; the project owner reported the full flow working |
| Pending complaints and tickets survive an app update | `PASS` | Debug build over debug build |
| First-time microphone permission, allowed | `PASS` | |
| Microphone permanently denied, then Settings | `NOT TESTED` | |
| Human MR/HI/mixed speech, 30 s+ mic soak | `NOT TESTED` | Longest handset recording so far is 29 s (valid audio) |
| Real mobile data without USB | `BLOCKED` | Needs a backend with a public HTTPS address |
| HTTPS origin, signing keystore, signed install and upgrade | `BLOCKED` | Owner inputs |

---

## 5. Vaani Call and Glass Styling (2026-12-31, `feat/vaani-call-glass`)

| Check | Result | Notes |
| --- | --- | --- |
| `npm run typecheck`, `npm test` | `PASS` | 17 files, 136 tests |
| Live call on `CPH2661` over the LAN backend: connect, greeting, transcript, hang up | `PASS` | Live AI |
| Interruption signal and speech understood by the live service | `PASS` | Script with a synthetic English voice, not on the phone |
| Vaani asks before filing, files once, then reads a saved ticket's status | `PASS` | 3 of 3 scripted text conversations with live AI; the filing and status replies were stubbed |
| Filing safety: duplicate, lost reply, refusal, token hidden from the model | `PASS` | Unit tests, mocked server |
| Complaint spoken and filed for real on the phone | `NOT TESTED` | Needs a person; no test complaints are sent to the shared server |
| Spoken Marathi and Hindi, echo on loudspeaker, long calls | `NOT TESTED` | Needs a person |
| Remove a saved photo or video | `PASS` | Unit tests only |
| Glass styling and scrolling on `CPH2661` | `PASS` | Median 16.6 ms, 95th percentile 16.7 ms per frame |

### Call screen redesign (2026-12-31)

| Check | Result | Notes |
| --- | --- | --- |
| `npm run typecheck`, `npm test` | `PASS` | 17 files, 138 tests |
| Live call on `CPH2661`: earpiece by default, speaker on, audio released after hang-up | `PASS` | Read from Android's audio service |
| Complaint spoken and filed on the phone | `PASS` | Real call by the project owner |
| Call limit | `BLOCKED` at times | The backend's AI key was on the free tier (20 calls a day) and returned `502` once it was used up |
| Bluetooth, wired headphones, screen off at the ear, how the sounds are heard | `NOT TESTED` | Needs a person and a headset |
