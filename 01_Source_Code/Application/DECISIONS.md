# AXIOM ZERO Mobile — Architecture Decision Records

## ADR-001: Mobile Framework & Minimal Stack
- **Decision:** Use **Vite + React + TypeScript (strict) + Tailwind CSS (local bundle) + Capacitor Android + Vitest + React Testing Library**.
- **Reason:** React + strict TypeScript simplifies reusable M2 design-system components, modular M3–M5 screens, and automated component/unit testing while keeping runtime overhead small. Avoid Redux, Firebase, and heavy UI frameworks.
- **Status:** Approved.

## ADR-002: Native HTTP + Vite Dev Proxy (Zero Backend CORS Edits)
- **Decision:** Use Capacitor's native `CapacitorHttp` plugin on Android (bypasses WebView CORS) and Vite's dev proxy forwarding `/api` during browser development.
- **Reason:** The read-only backend emits no CORS headers (`Access-Control-Allow-Origin`). Native HTTP works directly without modifying backend source.
- **Status:** Approved.

## ADR-003: Development Connectivity via USB `adb reverse`
- **Decision:** Primary physical-device dev endpoint is `http://127.0.0.1:5050` over `adb reverse tcp:5050 tcp:5050`. Emulator dev endpoint is `http://10.0.2.2:5050`. Allow custom endpoint configuration **only in development builds** and isolate credentials/cached data/pending submissions per server origin.
- **Reason:** Avoids binding the backend to `0.0.0.0`, avoids committing personal LAN IPs, and keeps release builds HTTPS-only with approved destinations.
- **Status:** Approved.

## ADR-004: Android Keystore-Backed Encrypted Storage
- **Decision:** Do **not** persist sensitive values (`access_token`, `recovery_nonce`, pending submission credentials, sensitive offline drafts) in plain Capacitor `Preferences` or browser `localStorage`. Use an Android Keystore-backed encrypted storage plugin (falling back to **in-memory only** if unavailable, never silently downgrading to plaintext). Use `Preferences` strictly for non-sensitive settings. Keep officer auth **session-scoped** (in memory, cleared on logout).
- **Reason:** Protects citizen ticket ownership tokens and recovery credentials on-device.
- **Status:** Approved.

## ADR-005: Idempotent Retry & Recovery Semantics (E05)
- **Decision:** Never auto-retry state-changing requests blindly. For `POST /api/grievances`, persist the exact submission payload, `Idempotency-Key`, and `recovery_nonce` in encrypted storage *before* sending. Source-verified backend contract (`extensions/governance/idempotency.py`):
  - Idempotent replay returns `HTTP 200` with `{ grievance_id, status, review_queue, department_id, due_date, idempotency_key, replayed: true }` — **no `access_token`**.
  - Recovering a ticket token after a lost response requires `POST /api/governance/recover` with `{ idempotency_key, recovery_nonce }`, which rotates and returns a fresh `access_token`.
  - When E05 is disabled/unavailable, never auto-resubmit after an uncertain failure; surface an honest unknown-status message.
- **Status:** Approved.

## ADR-006: Extension Feature Detection Without Public `/panel` or `/status`
- **Decision:** Do **not** call `GET /api/{module}/panel` or `GET /api/{module}/status` from unauthenticated citizen flows — source audit of `extensions/http.py` confirms both endpoints call `require_officer()`.
- **Reason:** Officer credentials must never be embedded in the app or sent on citizen requests. Citizen flows use verified non-secret configuration flags in dev builds; authenticated officer sessions may call `/status` and `/panel`. Always distinguish `401` (auth), `404` (disabled extension vs missing route), `503` (uninitialized service), and network errors.
- **Status:** Approved.

## ADR-007: Reconciled Phase Numbering (M0–M8)
- **Decision:** Standardize all docs on **M0–M8** (`M0 Baseline`, `M1 Foundation`, `M2 Design System`, `M3 Citizen`, `M4 Officer`, `M5 Seven Extensions`, `M6 Mobile Optimization`, `M7 Complete Testing`, `M8 Release APK`).
- **Reason:** Replaces the earlier M0–M6 numbering in `docs/FEATURE_PARITY.md` so progress tracking matches the project execution plan.
- **Status:** Approved.

## ADR-008: Backend Baseline & Contract Discrepancies (Document Only)
- **Decision:** Record verified differences between local backend checkout and remote reference without modifying the backend repository:
  1. Local `extensions` checkout (`53585aa`) is **7 commits behind** `origin/extensions` (`9af41e5`); all 7 commits are UI-only changes in `src/demo_zero/static/extensions/governance.js` and `src/demo_zero/templates/console.html` (zero Python/API differences).
  2. `serialize_citizen_ticket()` omits `missing_fields` / `missing_fields_json` (affects E01 follow-up UI after ticket reload).
  3. Web citizen textarea displays `0 / 1000`, while backend enforces `MAX_TEXT_CHARS = 2000`.
  4. `POST /api/intake` returns `422` on `IntakeIncompleteError` (long/unclear audio) and `400` when STT API keys (`GEMINI_API_KEY` / `SARVAM_API_KEY`) are absent.
  5. `extensions/http.py` registers blueprint flag groups as: `intelligence` (`E02`, `E06`), `governance` (`E01`, `E07`), `operations` (`E03`, `E04`, `E05`), while E05 draft/recover routes sit under `/api/governance/*` and E05 reminders / E07 escalations sit under `/api/intelligence/*`.
- **Status:** Recorded (no backend changes authorized).

## ADR-009: Capacitor 9 Multipart & Build-Mode Diagnostics Gating
- **Decision:**
  - Verified directly from installed Capacitor 9.2.1 Android source (`CapacitorHttpUrlConnection.java`): native Android multipart requests must use `dataType: 'formData'`, `headers: { 'Content-Type': 'multipart/form-data' }`, and an array of `{ type: 'string', key, value }` / `{ type: 'base64File', key, value, fileName, contentType }` entries rather than raw browser `FormData`.
  - Gate dev Diagnostics & Settings UI directly on `import.meta.env.MODE !== 'production'` so `npm run build` (production) tree-shakes them out while `npm run cap:debug` (`vite build --mode development`) includes them in `app-debug.apk`.
  - Verified Gradle `9.8.2` + AGP `9.4.1` + `compileSdkVersion 37` build cleanly on global JDK `26.0.1` without installing JDK 21 or modifying system-wide Java settings.
  - Debug-only `android/app/src/debug/res/xml/network_security_config.xml` permits cleartext HTTP strictly for `127.0.0.1`, `localhost`, and `10.0.2.2`; main/release config strictly enforces HTTPS (`cleartextTrafficPermitted="false"`) and `android:allowBackup="false"`.
- **Status:** Implemented in M1.

## ADR-010: Physical-Device Defect Fixes & Logging Policy (M1.1)
- **Decision:**
  - Set `loggingBehavior: 'none'` in `capacitor.config.ts` after observing Capacitor's default debug bridge logger dumping `CapacitorHttp` request/response payloads to Android `logcat`.
  - Match exact backend `GET /api/meta` contract (`seeded: { cached?, categories, departments, history }`) and E04 `EvidenceSubmission` fields (`before_mime`, `after_mime`, `review_status`).
  - Explicitly pass `evidence_mode: 'before_after'` with both `before_photo` and `after_photo` when testing photo evidence uploads; `e04.py` silently stores `officer_note` without saving photos when `evidence_mode` is omitted and policy does not require photos.
  - Note: USB `adb reverse` + `@capacitor/network` check showed transient `OFFLINE` rejection when cellular/Wi-Fi briefly fluctuated on the test device; keep `ensureOnline()` fail-safe for remote origins (consider loopback exemption only if approved in M6).
  - Keep `jsdom`/`parse5` dev-only audit remediation deferred to a dedicated dependency-hygiene commit (`npm audit --omit=dev` has `0` vulnerabilities).
- **Status:** Implemented in M1.1.

## ADR-011: M2 Design System Tokens, Navigation, Contrast & Civic Language
- **Decision:**
  - Navigation labels approved: Citizen (`Home`, `New Complaint` [visually prominent], `My Tickets`, `More`); Officer (`Overview`, `Queue`, `Operations` [Groups + Work Orders], `More`).
  - Citizen copy avoids architecture jargon (*"Saved securely on this device"*, *"An officer will review your complaint"*, *"Retry safely"*, *"Expected resolution date"*, *"Personal information screened"*). Idempotency keys & recovery nonces stay strictly internal.
  - Voice-first parity: complaint composition presents *Speak your complaint* and *Type your complaint* as equally accessible primary actions.
  - WCAG AA contrast verified mathematically & enforced via semantic tokens: `#526579` muted text on `#EEF3F7` canvas (`5.38:1` vs `#5F7185` `4.49:1`), `#924F04` dark amber text on `#FEF3DC` amber-soft (`5.70:1` vs `#C26D09` `3.48:1`).
  - Light theme implemented first via semantic CSS custom properties structured for future `[data-theme="dark"]` without component rewrites.
  - Preserve full parity in docs & design: E01 both 4-CSV and advanced raw JSON policy activation; E07 authorized demo simulation clock controls; E04 both `officer_note` and paired `before_after` modes; E05 secure recovery workflow.
  - Android Back button uses an overlay stack (`src/navigation/overlayStack.ts`) so open dialogs/sheets dismiss before popping navigation routes.
- **Status:** Approved & implemented in M2.

## ADR-012: M3.1 Citizen Localization, Draft Guard & Backend Discrepancies
- **Decision:**
  - Lightweight typed dictionary (`src/i18n/citizen.ts`) supports English (`en`), Marathi (`mr`), and Hindi (`hi`) interface text with zero extra i18n library overhead. Interface language persists in `@capacitor/preferences` (non-sensitive setting), while complaint language (`en | mr | hi | mixed`) remains strictly independent.
  - Hide fixed `BottomNav` while any `INPUT`/`TEXTAREA` is focused or `window.visualViewport` shrinks > `140px`, preventing soft-keyboard overlap observed on `CPH2661`.
  - `ConfirmDialog` stacks vertically (`flex-col`) on mobile so safe cancel/keep actions sit above destructive actions.
  - Citizen text intake enforces the verified backend limit (`MAX_TEXT_CHARS = 2000`) rather than the website textarea's `1000` display cap.
  - **Audit discrepancy noted (security):** Web `index.html:831` attaches `sessionStorage.officerToken` on `GET /api/grievances/{id}` if present. Mobile **strictly refuses** to attach officer tokens to citizen requests.
  - **Audit discrepancy noted (schema):** Web `index.html` references `langfuse_trace_url` and `audit_logs` on submission/tracking where present, whereas `serialize_citizen_submission()` and `serialize_citizen_ticket()` omit them; mobile follows the citizen-safe serializer contract strictly.
- **Status:** Implemented in M3.1.

## ADR-013: Local Zero-Dependency Native Audio Plugin (`AxiomAudioPlugin`) & Keystore Init Coalescing
- **Decision:**
  - Implement voice recording and playback via a minimal local Capacitor plugin (`android/app/src/main/java/com/axiomzero/mobile/AxiomAudioPlugin.java`) using Android `MediaRecorder` (`MPEG_4`/`AAC`, `audio/mp4`, `.m4a`, 16 kHz mono 48 kbps, 120s cap) and `MediaPlayer`, with a browser `MediaRecorder` fallback in `src/audio/voiceService.ts` for desktop dev and tests.
  - Coalesce concurrent `initSecureStorage()` calls behind a single shared `initPromise` so parallel startup reads from `App` and `CitizenApp` never observe a premature `memory-only` state.
  - **Reason:** Zero new npm or Gradle dependencies (zero added audit risk), avoids Chromium WebView WebM `Infinity` duration and OEM background-mic leaks, provides real `AudioFocus` and `handleOnPause()` interruption handling, enforces `RECORD_AUDIO` only (zero broad storage permissions), stores temporary audio exclusively in app-private `cache/axiom_voice/` (never base64 in Keystore/Preferences), and outputs `audio/mp4` natively accepted by backend `ALLOWED_AUDIO_MIMES`.
- **Status:** Implemented & verified on `CPH2661` in M3.2.

## ADR-014: D-08 Immutable Intake Snapshot, Conditional E05 Keys & Post-Create Storage Resilience (M3.3)
- **Decision:**
  - Preserve an immutable `IntakeSnapshot` (`src/citizen/draftReview.ts`) captured from `POST /api/intake/draft` or accepted **unedited** voice intake (`IntakeResponse`). Editing source text or transcript immediately invalidates the snapshot so stale normalization/summary cannot survive.
  - Submit all source-verified D-08 fields (`original_normalized_english`, `original_broad_location_taluka`, `original_broad_location_locality`, `draft_edited`) matching `web.py:584-602` and `index.html:602-625`, and replace any stale AI summary locally when `draft_edited` is true.
  - Never overwrite a citizen's manually entered location with AI-extracted location.
  - When E05 is disabled, omit `Idempotency-Key` / pending-store writes and **never** auto-retry ambiguous timeout/network failures. When E05 is explicitly enabled, persist `{ idempotencyKey, recoveryNonce, payload }` before sending and reuse them on explicit retry.
  - After a confirmed `HTTP 201`, local secure-storage write failures return `storageSaved: false` rather than throwing so the Result screen displays the Ticket ID honestly and never invites a duplicate resubmission.
  - Pin `AppHeader` above a dedicated scrolling `<main className="flex-1 overflow-y-auto">` inside `h-dvh overflow-hidden` so scrolled content never bleeds behind white status-bar icons on Android `EdgeToEdge`.
- **Status:** Implemented & verified on `CPH2661` in M3.3.

## ADR-015: Authoritative Citizen Transitions, Reconciliation & Local-Only Ticket Removal (M3.4)
- **Decision:**
  - Drive Confirm and Dispute/Reopen controls **exclusively** from the backend `allowed_citizen_transitions` array (`Closed` enables Confirm, `In Progress` enables Dispute/Reopen). If missing or malformed, fail closed (disable mutations until refreshed).
  - Treat null `category_id`, `department_id`, `category`, or `department_name` on the tracking serializer (`serialize_citizen_ticket()`) identically to `triage_pending` on the submission serializer so manual-review state is never lost.
  - Build `Timeline` entries exclusively from verified record fields (`submitted_at`/`submission_date`, `department_name`, `notifications`, `resolved_at`/`resolution_date`, `resolution_text`, `disputed` + `citizen_feedback`).
  - On `HTTP 409` conflict or ambiguous `timeout`/`network` mutation failure, **reconcile via `GET /api/grievances/{id}`** instead of blindly retrying a mutation.
  - Provide local-only `Remove from this device` (`removeTicketToken`) with clear warning that backend grievances are never deleted.
  - Load up to 25 saved citizen tickets in parallel via `Promise.allSettled` (never using officer-only `/api/grievances/history`).
- **Status:** Implemented & verified on `CPH2661` in M3.4.

## ADR-016: Citizen-Only Mobile Scope Revision (Supersedes M4 Officer Scope)
- **Decision:** **AXIOM ZERO Mobile is officially a CITIZEN-ONLY application.** The officer console (`O01–O13` and all officer-only extension administration UIs) remains exclusively on the existing website (`agentic-ai-grievance-demo`).
  - **Preserved numbering:** Existing `M0–M8` numbering stays intact; **M4 (Officer Application)** is marked `OUT_OF_SCOPE (Website Only)`. Do **not** create `feat/officer`.
  - **Next phase:** After PR #3 (`feat/citizen` → `develop`) merges, proceed directly to **M5 (Citizen-Side Extensions)** focusing on `E01` citizen follow-up supplement intake and `E05` offline drafts, sync & `C12` lost-response token recovery (plus preserving backend-driven `E02`/`E03`/`E04`/`E07` citizen-safe behaviors).
  - **Superseded clauses (historical records preserved above):**
    - `ADR-004` officer session-scoped auth clause → removed from mobile runtime (`OfficerSession` helpers deleted).
    - `ADR-006` officer `/status` & `/panel` call clause → removed from mobile runtime (`verifyOfficerToken`, `getModuleStatus`, `uploadEvidencePhotos`, `fetchEvidencePhoto`, `fetchBinary`, and `X-Officer-Token` header branch deleted from `AxiomApiClient`). Defensive `x-officer-token` redaction in `src/security/redact.ts` is intentionally **retained**.
    - `ADR-011` officer bottom-navigation specification (`Overview / Queue / Operations / More`) → superseded (website only).
  - **Retained citizen-facing text:** Plain-language status copy explaining that an officer reviews, assigns, or resolves a citizen's complaint remains untouched.
- **Reason:** Eliminates privileged-credential attack surface from mobile builds, reduces maintenance/testing duplication with the existing web officer console, and focuses Android engineering on citizen accessibility, multilingual voice/text intake, and offline resilience.
- **Status:** Approved & implemented on `feat/citizen`.

## ADR-017: Local-Only Encrypted Offline Drafts & Non-Rotating C12 Token Recovery (M5.1 / E05)
- **Decision:**
  - Keep all sensitive offline drafts and pending E05 submission records **strictly in Android Keystore encrypted storage** (memory-only fallback if unavailable), isolated per backend origin (enforced by storage namespace AND record-level `origin` check).
  - **Disable / prohibit** calls to unauthenticated backend `POST /api/governance/drafts` and `GET /api/governance/drafts/<draft_id>` until proper access control exists.
  - Normalize any pending submission stuck in `IN_FLIGHT` or legacy `PENDING_SEND` after app restart/force-stop to **`UNCERTAIN`**, preserving the original immutable payload, `Idempotency-Key`, `recovery_nonce`, and `createdAt`.
  - Keep automatic network-reconnection submission **disabled**; citizens explicitly trigger `Retry safely` or `Recover access` from `Pending submissions` inside `More` (surfaced via compact warning banners on `Home` and `My Tickets`).
  - Never downgrade an `UNCERTAIN` record back to `WAITING_CONNECTIVITY` on offline retry, and never auto-generate a new `Idempotency-Key` on `HTTP 409`.
  - **Non-rotating `C12` recovery:** because backend `POST /api/governance/recover` rotates the ticket token and invalidates the old token (`401`), always check `GET /api/grievances/{id}` with any existing saved token **before** calling `/recover`. Skip rotation if the existing token works or if verification hits a transient network error. Serialize retries and recoveries per `idempotencyKey`. Persist the replacement token securely **before** verifying `GET /api/grievances/{id}` and clear the pending recovery record **only after both persistence and verification succeed**.
  - Distinguish removing an unsent complaint (`WAITING_CONNECTIVITY`) from removing a potentially server-committed recovery record (`UNCERTAIN` / `NEEDS_RECOVERY` / `CONFLICT`) via explicit confirmation dialogs.
- **Reason:** Eliminates plaintext/unauthenticated PII exposure on server draft endpoints, prevents accidental loss of valid ticket access via unnecessary token rotation, and guarantees exactly-once grievance creation under unstable mobile networks.
- **Status:** Implemented & verified on `CPH2661` (`GRV-00801`, `grievances=801`, `work_orders=1`, `idempotency_keys=1`, `grievance_drafts=0`, zero logcat leaks).

## ADR-018: Post-Submission E01 Dynamic Intake Supplement & Missing-Fields Gap Safeguard (M5.2)
- **Decision:**
  - Integrate E01 citizen dynamic intake **post-submission via `TicketDetailScreen` (`Add details`)** when `VITE_EXT_E01` is enabled and the ticket has an assigned `category_id` (not manual triage). Do **not** invent pre-submission category IDs or duplicate classification on mobile.
  - Render backend-defined `text`, `integer` (with optional `min..max` range), `boolean`, and `enum` (`|`-separated) fields strictly without executable HTML/scripts or hardcoded municipal values. Fail unknown or malformed definitions safely to an informational note.
  - Preserve strict JSON types (`boolean` `false` and `integer` `0` are valid answers) and **submit only intentionally entered/changed fields** so existing server answers are never overwritten with empty defaults.
  - Never reuse E05 `Idempotency-Key` headers for `POST /api/governance/grievances/{id}/supplement`.
  - Inspect `missing_fields`, `invalid_fields`, and `remaining_gaps` on every `HTTP 200` reply; never display complete success if any gap or invalid field remains.
  - Because `serialize_citizen_ticket()` omits `missing_fields`, `missing_fields_json`, and `answers`, label reopened forms as optional **Additional details** and never fabricate unanswered question counts.
  - Fix `BottomSheet` focus-steal bug by storing `onClose` in a ref so inline parent closures never re-run the mount focus effect during typing.
  - Keep E05 mismatch safety strict: block unsafe retry whenever backend E05 is known to be disabled (`lastErrorKind: 'e05_disabled'`), and keep EN/MR/HI offline wording explicit about manual sending.
- **Reason:** Matches backend E01 merge/validation semantics verbatim while maintaining full portability across alternative policy datasets and zero silent data loss.
- **Status:** Implemented & verified on `CPH2661` (`V2-SYNTH-E01`, `GRV-00802`, `answers_json: { houses_count: 0, blocks_road: false, landmark_detail: "Platform Gate 2", urgency_level: "medium" }`, `missing_fields_json: []`, zero logcat leaks).

## ADR-019: E05 `originalAttemptProtected` Origin Tracking & Non-Fixed Flex `BottomNav` (M6.2)
- **Decision:**
  - **E05 `OFF → ON` transition protection (`1d99086`):** Persist `originalAttemptProtected?: boolean` on `PendingSubmissionRecord` **before** the very first `POST /api/grievances` leaves the device (set `true` only when `probeBackendE05Support()` returns `'supported'` beforehand). On retry of any `UNCERTAIN` record (including legacy records where the flag is `undefined`), fail closed immediately with `E05_ORIGIN_UNPROTECTED` and send zero `POST /api/grievances` requests — even if the backend currently reports E05 enabled.
  - **Shared `BottomNav` layout clearance (`f9ca499`):** Render `BottomNav` as a non-fixed `shrink-0` flex child (`fixed={false}`) with `safe-bottom` inside `CitizenApp`'s `h-dvh overflow-hidden flex flex-col`, paired with `min-h-0` and clean `pb-6` on `<main>`, eliminating fixed-overlay bottom clipping across all screens and `1.3×` font scale.
  - **Branded zero-delay splash & adaptive icon (`10da60e`):** Configure `androidx.core.splashscreen.SplashScreen.installSplashScreen(this)` and `Theme.SplashScreen` (`windowSplashScreenBackground` `#0F1F30`, `windowSplashScreenAnimatedIcon` `@drawable/ic_splash_logo`, `postSplashScreenTheme` `@style/AppTheme.NoActionBar`, solid `#0F1F30` fallback) with adaptive vector icons + Android 13 monochrome layer + legacy PNGs. Remove default Capacitor `drawable-v24/ic_launcher_foreground.xml` robot icon.
  - **Reason:** Closes a real backend `E05=OFF → ON` duplicate-creation bug without backend changes (isolated DB proof: naive retry `802/2`, fixed client `801/1`), eliminates scattered fixed bottom-padding hacks, and removes the blank cold-launch frame.
- **Status:** Implemented & verified on `CPH2661` (`91/91` tests PASS).

## ADR-020: M6.4 Default Language Sync, Offline Flicker Debounce, 6-Tap Voice Review & Zero-Vuln Dev Tooling
- **Decision:**
  - **`UX-18` default complaint language (`5ef8966`):** Sync `draft.complaintLanguage` to `interfaceLang` (`en | mr | hi`) strictly while `complaintLangTouchedRef.current === false` (before manual complaint-language selection or saved-draft hydration). Preserve strict independence afterward.
  - **`UX-19` offline-flicker debounce (`5ef8966`):** Debounce `connected: false` events in `subscribeNetworkState()` by `800ms` while emitting `connected: true` immediately; cancel pending timers on reconnect or unsubscribe.
  - **`UX-20` 6-tap voice review path (`5ef8966`):** When `existingTypedText` is empty, offer primary `Continue to review` (reusing unedited `IntakeSnapshot` or re-running intake/fallback when edited) alongside secondary `Edit in text box`. Never auto-submit `POST /api/grievances`, and retain the replace confirmation dialog when typed text exists.
  - **Dev dependency remediation (`af7fcde`):** Upgrade `jsdom` from `^26.0.0` to `^28.1.0` (Node `>=20.19/22.12/24`, pulls patched `parse5 >= 8.1.1`) rather than breaking `jsdom@31`, achieving `0` vulnerabilities across both `npm audit` and `npm audit --omit=dev`.
  - **R8 release verification:** Confirmed Capacitor's consumer ProGuard rules keep `com.axiomzero.mobile.AxiomAudioPlugin` and all `@PluginMethod` entries intact in `seeds.txt` (`app-release-unsigned.apk`, `1,228,581` bytes, `lintVitalRelease` clean).
- **Status:** Implemented & verified (`15/15` test files, `106/106` tests PASS, `npm audit` = `0`).

## ADR-021: Citizen Photo & Video Evidence via System Camera
- **Decision:**
  - Citizens can take a photo, record a video, or choose files (up to 5) while composing by voice or text, on Draft Review, and later from Ticket Detail.
  - Capture uses a local plugin (`AxiomCameraPlugin.java`) that opens the phone's own camera app. The app does **not** declare the `CAMERA` permission. Captures are written to app-private `cache/axiom_media/` and deleted as soon as they are read; leftovers are deleted on next launch.
  - Photos are always re-encoded in the WebView to JPEG (longest edge `2048px`), which keeps uploads small and removes EXIF data including GPS. Files must fit the backend's container list and `10 MB` request cap.
  - Videos **recorded in the app** are re-encoded on the phone by `VideoCompressor.java` (AndroidX Media3 Transformer): 720p H.264/AAC at 2 Mbps, cut to 30 seconds, HDR converted to SDR, MP4 location entry dropped. Android has no simple platform API for this, so Media3 is an accepted new native dependency (about 0.6 MB in the release APK). A 30-second recording on `CPH2661` was `10.76 MB` before and `8.8 MB` after.
  - Videos **chosen from the phone** are not re-encoded: over `10 MB` they are rejected, and any embedded location or device details remain. Recorded videos keep device details such as the phone model.
  - Uploads start only after `POST /api/grievances` succeeds and this phone holds a working ticket token. They never delay or change complaint submission.
  - The upload route has no idempotency key. Every attachment gets a unique file name, and after an ambiguous failure or before a manual retry the client looks for that name in `GET /api/grievances/{id}/videos` before sending again.
  - Attachments are held in memory only. They are too large for Keystore storage and must not be written in plaintext, so an offline-queued complaint does not include them and the UI says so.
- **Backend requirement:** photos need backend `extensions` at or after PR #70 (`feat/inline-media-autosave`). Older versions accept video only and reject photos with `400`; versions without the route return `404`. Both are shown per file.
- **Status:** Implemented on `feat/camera-media`; photo and video capture verified on `CPH2661`.

## ADR-022: Never Send a First Attempt Without a Duplicate-Protection Answer
- **Decision:** with E05 on, a first submission is sent only if the capability probe returned `supported` or `disabled`. When it returns `unknown` (server unreachable, `5xx`), nothing is sent, the draft is kept, and Submit stays available.
- **Reason:** previously the complaint was sent anyway with `originalAttemptProtected: false`. If that also failed, the citizen was left with a record that could never be retried (ADR-019), although nothing had reached the server. Reproduced on `CPH2661`.
- **Status:** Implemented; unit test and device check `PASS`.

## ADR-023: No Complaint Language Setting
- **Decision:** citizens write or speak in any language and are never asked which. The complaint language selector (`UX-18`, ADR-020) and the detected-language labels are removed. The interface language setting stays. Complaints prepared without the backend's AI are sent with `language: "unknown"`.
- **Reason:** the selector never reached the backend, which detects and translates by itself. Gujarati, Tamil, Bengali, Urdu, Spanish and Minglish text all came back as correct English, but the backend's `language` value was often wrong (Tamil as `en`), so showing it would mislead citizens.
- **Status:** Implemented. Speech was not tested in those languages.

## ADR-024: Live Voice Call With Vaani
- **Decision:**
  - The app uses the website's call protocol (backend `extensions` from PR #75). `POST /api/call/session` creates the session; the persona, tools and API key stay on the backend. The phone then streams audio to `wss://generativelanguage.googleapis.com` with a short-lived token that is kept in memory and never logged. This is the only destination besides the approved backend.
  - The button appears only when `GET /api/call/status` reports `configured: true`.
  - `file_grievance` follows the normal submission rules (ADR-005, 019, 022): probe E05, persist before sending, never send again after an unclear failure. The access token goes to encrypted storage and is never shown to the model.
  - `check_ticket_status` works only for tickets saved on this phone, using the saved token. The website puts the token in the URL, which the backend rejects.
  - Unlike the review screen, the final "yes" is spoken. The app instructs Vaani to read the complaint back and ask before filing, but the model enforces this, not the app.
  - Playback stops on `output.interrupted`. The call ends when the app goes to the background, because Android stops the microphone there.
  - Not copied from the website: the snow animation, the caller tune and the fixed 7-second wait.
- **Permission:** `MODIFY_AUDIO_SETTINGS` (granted automatically) is required by the WebView for live microphone audio.
- **Status:** Implemented on `feat/vaani-call-glass`. See `docs/M7_M8_TEST_REPORT.md` section 5.

## ADR-025: Glass Surfaces
- **Decision:** cards, navigation, sheets and dialogs are translucent with a backdrop blur, over a soft gradient made from the existing emerald and info colors. Brand colors, layout and type are unchanged. Use `ax-backdrop`, `ax-glass`, `ax-glass-strong` (on a scrim) and `ax-glass-dark` from `src/index.css`; do not style glass per component.
- **Constraint:** an element with `backdrop-filter` becomes the containing block for `position: fixed` children, so sheets and dialogs must not be rendered inside an `ax-glass` element.
- **Fallback:** solid surfaces when the WebView has no `backdrop-filter`, or when the phone asks for less transparency or more contrast.

## ADR-026: Phone-Style Call Screen and Audio Routing
- **Decision:**
  - The Vaani call looks and behaves like a phone call: mute, speaker, output picker (phone, wired, Bluetooth), captions, timer.
  - `AxiomCallAudioPlugin.java` owns the output. It uses `setCommunicationDevice` on Android 12+ and the older speaker/SCO calls below that. It applies the route again shortly after start, because the WebView chooses its own output when the microphone opens.
  - Default output is Bluetooth, then wired, then the earpiece. Headphones connected during a call take over.
  - The screen turns off at the ear (proximity lock) only while the earpiece is in use.
  - Sounds for answered, complaint filed and call ended play through the call's own audio context, so they use the same output as her voice. A missing sound never affects the call.
- **Permissions:** `WAKE_LOCK`, and `BLUETOOTH` on Android 11 and older only. Both are granted automatically.
- **Sounds:** trimmed copies of Pixabay sound effects 522217 (answered), 374228 (complaint filed) and 270349 (ended), in `src/call/sounds/`.
- **Status:** Implemented on `feat/vaani-call-glass`.

## ADR-027: APKs Are Published Through GitHub Releases
- **Decision:** `release-apk.yml` builds and publishes APKs. They are never committed to the repository. The server address decides the build type: a private `http://` address gives a demo (debug) pre-release; an `https://` address gives a signed production build, saved as a draft so the owner gives the final approval. An unsigned production build is refused.
- **Version:** the workflow passes its run number as `AXIOM_VERSION_CODE`; local builds stay at 1.
