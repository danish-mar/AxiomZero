# AXIOM ZERO Mobile — Feature Parity Checklist (M0–M8)

Feature-parity reference: `agentic-ai-grievance-demo` (`origin/extensions` at `9af41e5`).  
Local runtime reference: `extensions` checkout at `53585aa` (7 UI-only commits behind; identical API).

Status legend: `TODO` | `IN_PROGRESS` | `DONE` | `BLOCKED`

---

## M1 — Mobile Foundation (`feat/foundation`)

| ID | Capability | API / Mechanism | Status |
| --- | --- | --- | --- |
| F01 | Vite + React + TS (strict) + Tailwind + Capacitor Android | Tooling | TODO |
| F02 | Centralized API client (`CapacitorHttp` native + Vite proxy) | `GET/POST/PATCH/PUT`, multipart, binary, timeouts, cancellation | TODO |
| F03 | Android Keystore-backed encrypted storage | Tokens, nonces, pending credentials, sensitive drafts | TODO |
| F04 | Origin-isolated dev endpoint config (`127.0.0.1:5050` / `10.0.2.2:5050`) | Debug-only cleartext | TODO |
| F05 | Navigation foundation + Android back button + network detection | `@capacitor/app`, `@capacitor/network` | TODO |
| F06 | Dev diagnostics: metadata, categories, departments | `/api/meta`, `/api/categories`, `/api/departments` | TODO |
| F07 | Test complaint submission + idempotency + recovery | `POST /api/grievances`, `POST /api/governance/recover` | TODO |
| F08 | Ticket retrieval + invalid token rejection | `GET /api/grievances/{id}` | TODO |
| F09 | Officer auth verification (session-scoped) | `GET /api/officer/me` | TODO |
| F10 | Audio & evidence photo upload compatibility probe | `POST /api/intake`, `POST /api/operations/grievances/{id}/evidence`, photo GET | TODO |
| F11 | Debug APK build | Gradle `assembleDebug` | TODO |

---

## M2 — Design System (`feat/design-system`)

16 core + 2 supporting reusable AXIOM ZERO mobile components (Button, Input/TextArea, ComplaintCard [citizen/officer separate contracts], StatusBadge [lifecycle vs derived], BottomNav [Citizen: Home / New Complaint / My Tickets / More; Officer: Overview / Queue / Operations / More], AppHeader, LanguageSelector [interface vs complaint language], SearchBar, LoadingSkeleton, ErrorMessage, ConfirmDialog, BottomSheet, FileUploadControl, VoiceRecorder, EmptyState, NotificationBanner, FilterChips, Timeline) + semantic design tokens (`#0F1F30` navy, `#1F6B56` emerald, `#EEF3F7` canvas, `#526579` muted for WCAG AA on canvas, `#924F04` dark amber on `#FEF3DC` amber-soft) + dev-only component showcase & 5 mobile visual previews. Status: `IN_PROGRESS`.

---

## M3 — Citizen Application (`feat/citizen`)

| Task ID | Feature | Web Source | API(s) | Status |
| --- | --- | --- | --- | --- |
| C01 | Citizen home | `index.html` | Keystore saved tickets + `GET /api/grievances/{id}` | `DONE` |
| C02 | Language selection (`en`/`mr`/`hi` UI + independent `en`/`mr`/`hi`/`mixed` complaint) | `index.html` | — | `DONE` |
| C03 | Text complaint submission (max 2000, explicit confirm) | `index.html` | `POST /api/intake/draft`, `POST /api/grievances` | `DONE` |
| C04 | Voice complaint submission (native `AxiomAudioPlugin`, audio upload, live Gemini STT) | `index.html` | `POST /api/intake` (multipart `audio`) | `DONE` *(human MR/HI/mixed speech & ≥30s soak pending)* |
| C05 | Draft review and D-08 correction protection | `index.html` | `POST /api/intake/draft`, `POST /api/grievances` | `DONE` |
| C06 | Location selection (editable taluka/locality, max 80, user-wins merge) | `index.html` | — (dynamic from intake/draft) | `DONE` |
| C07 | Submission confirmation (`triage_pending` safe, storage-failure safe) | `index.html` | `POST /api/grievances` | `DONE` |
| C08 | Ticket tracking (saved history, search, filter chips, manual ID+token lookup) | `index.html` | `GET /api/grievances/{id}` | `DONE` |
| C09 | Ticket details and backend-only timeline (null `category_id`/`department_id` safe) | `index.html` | `GET /api/grievances/{id}` | `DONE` |
| C10 | Confirm resolution (strictly via `allowed_citizen_transitions`) | `index.html` | `POST /api/grievances/{id}/confirm` | `DONE` |
| C11 | Dispute / reopen resolution with reason (`409` & timeout reconciled) | `index.html` | `POST /api/grievances/{id}/dispute` | `DONE` |
| C12 | Ticket history & access recovery | `index.html` + `governance.js` | Keystore + `POST /api/governance/recover` | `DONE` *(saved history, local removal, E05 offline pending queue, and non-rotating `C12` recovery UI verified on `CPH2661` with `VITE_EXT_E05=true`)* |

---

## M4 — Officer Application (`OUT_OF_SCOPE` — Website Only)

> **Scope Revision (`ADR-016`):** AXIOM ZERO Mobile is officially **citizen-only**. All `O01–O13` officer capabilities remain exclusively on the existing website (`console.html` in `agentic-ai-grievance-demo`). Do **not** create `feat/officer` or implement these screens on Android. Milestone numbering `M0–M8` is preserved for history.

| Task ID | Feature | Mobile Status | Location |
| --- | --- | --- | --- |
| O01–O13 | Officer auth, dashboard, queue, filters, detail, manual triage, assignment, resolve/reopen, duplicate groups, group approval/split, SLA monitoring, work orders, audit logs | `OUT_OF_SCOPE` | Existing website only |

---

## M5 — Seven Extensions (`E01–E07` Citizen-Only Parity Audit)

Every backend extension was audited directly against `src/demo_zero/extensions/` in `agentic-ai-grievance-demo` (`53585aa` local / `9af41e5` `origin/extensions`).

| Ext | Citizen-Facing Capability | Officer-Only (Website) | Backend-Only Behavior | Existing Citizen API Contract(s) | Mobile Requirement (M5) | Dependencies | Required Tests | Compatibility Gaps |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **E01** | Dynamic intake schema & follow-up supplement answers | Policy listing & activation (4-CSV + raw JSON) | Schema validation & versioning | `GET /api/governance/intake/schema?category_id=&taluka=` (public); `POST /api/governance/grievances/{id}/supplement` (`X-Ticket-Token`, `{ answers }`) | **DONE_IN_PR (`M5.2`):** post-submission `Add details` dynamic form (`text`/`integer`/`boolean`/`enum`/safe unknown), strict JSON typing (`0` & `false` preserved), omits untouched fields, partial/invalid HTTP `200` honesty, `CPH2661` verified (`V2-SYNTH-E01`, `GRV-00802`) | M3.4 Ticket Detail, `X-Ticket-Token` | 13 M5.2 tests + live `CPH2661` E01+E05 E2E | `serialize_citizen_ticket()` **omits `missing_fields` / `missing_fields_json` / `answers`** — cannot show verified unanswered counts after reopening a ticket (labeled optional `Add details`) |
| **E02** | None directly (privacy/safety notice only) | `GET /api/intelligence/grievances/{id}/security-events` | Automatic input screening inside `POST /api/intake*` & `POST /api/grievances` | Handled transparently by core intake/submit endpoints | Keep citizen privacy notice & safe error copy; never expose detection details or attack text | M3.1–M3.3 | Confirm error copy leaks zero rule internals | None for citizens |
| **E03** | Indirect updates via ticket `notifications` | All `/api/operations/.../tasks*` routes (`require_officer()`) | Task dependency/transfer orchestration & citizen notification emission | `GET /api/grievances/{id}` (`notifications[]`) | Display citizen-safe updates already in M3.4 Timeline; no task UI | M3.4 | Verify `notifications` render cleanly without internal task IDs | No public citizen task status endpoint (by design) |
| **E04** | Indirect closure gating (`409` if policy blocks) | All `/api/operations/.../evidence*` & `/photo/<side>` (`require_officer()`) | `can_close(..., actor="CITIZEN")` closure gate; paired photo storage & review | `POST /api/grievances/{id}/confirm` (`409` when gated) | Handle `409` cleanly via M3.4 GET reconciliation; no officer photo UI | M3.4 | `409` closure-gate reconciliation | No citizen-facing photo upload/view endpoint in backend |
| **E05** | Offline drafts (**local encrypted only**), safe idempotent retry, **`C12` lost-reply token recovery** | `GET /api/intelligence/grievances/{id}/reminders` (`require_officer()`) | Idempotency ledger, conflict (`409`), nonce-verified token rotation | `POST /api/governance/recover` (public); `POST /api/grievances` (`Idempotency-Key` + `recovery_nonce`). *Server draft `GET`/`POST /api/governance/drafts` intentionally NOT used (unauthenticated).* | **DONE_IN_PR (`M5.1` + follow-ups):** local encrypted pending queue, restart `IN_FLIGHT -> UNCERTAIN`, manual-send EN/MR/HI wording, mismatch guard (`e05_disabled`), non-rotating `C12` recovery UI, `CPH2661` verified | M1 Keystore, M3.3 submission | 14 M5.1 tests + `CPH2661` drop-after-commit E2E (`GRV-00801`) | Replay `200` omits `access_token` (requires `/recover`); server draft endpoints are unauthenticated (disabled on mobile until access control exists) |
| **E06** | None | All `/api/intelligence/hotspots*` (`require_officer()`) | Spatial clustering & hotspot proposals | None | **Out of scope for mobile** (website only) | — | Confirm zero hotspot calls in mobile prod bundle | None |
| **E07** | Indirect status/escalation updates via `notifications` | `GET /api/intelligence/grievances/{id}/escalations` & `POST /api/governance/clock/advance` (`require_officer()`) | SLA escalation ladder & reminder generation | `GET /api/grievances/{id}` (`notifications[]`) | Display escalation/reminder updates if emitted into citizen `notifications`; no clock/escalation UI | M3.4 | Verify escalation notification rendering without officer metadata | No public citizen escalation-timeline endpoint (by design) |

### Known Backend Compatibility Gaps (Document Only — No Backend Edit)
- **Citizen `missing_fields` omission:** `serialize_citizen_ticket()` omits `missing_fields` and `missing_fields_json`. Mobile UI **must not** fabricate missing questions or assume the category schema alone identifies which follow-up questions remain unanswered after reopening a ticket.
- **No public extension discovery endpoint:** `/api/{module}/status` and `/api/{module}/panel` require officer authentication; mobile uses non-secret build-time feature flags and distinguishes `404` disabled vs `404` missing route vs `503` uninitialized.
- **E05 replay omits `access_token`:** Token recovery requires `POST /api/governance/recover` with `{ idempotency_key, recovery_nonce }`.
- **E05 reminders are officer-only:** `GET /api/intelligence/grievances/{id}/reminders` calls `require_officer()`.

---

## M6–M8

- **M6 (`feat/mobile-polish`):** Android back-button polish, keyboard-safe layouts, safe areas/cutouts, camera/gallery/mic permissions UX, backgrounding/resuming, network recovery, draft preservation, responsive layouts, Marathi/Hindi Devanagari font rendering, accessibility, app icon, splash screen, perf. `TODO`.
- **M7 (`feat/testing`):** Unit, integration, system, cross-platform sync, failure/timeout/retry, feature parity, physical device matrix + all 8 critical acceptance gates. `TODO`.
- **M8 (`main` release):** Signed APK, versioning, install/upgrade test, release & recovery docs. `TODO`.
