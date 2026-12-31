# AXIOM ZERO Mobile — M6.1 Citizen UX & Visual Audit

- **Branch:** `feat/mobile-polish` (branched from merged `develop` `09ba927` — **audit only, zero UI changes made**)
- **Physical Test Device:** OPPO `CPH2661` (`1240×2772`, Android, `font_scale 1.0` and `1.3` tested and restored to `1.0`)
- **Scope:** Citizen-only Android application (`ADR-016`). Officer console remains exclusively on the website.
- **Data:** Synthetic test complaints & isolated backends only (`agentic-ai-grievance-demo` untouched).

---

## 1. Complete Citizen Screen & State Inventory

All screenshots below are real full-screen physical-device captures from `CPH2661`:

| # | Screen / State | Verified Screenshot Reference | Language |
| --- | --- | --- | --- |
| 1 | Application launch (cold start) | `docs/screenshots/m6.1/01-app-launch-splash.png` | — |
| 2 | Citizen Home (normal & updated) | `docs/screenshots/m3.1/01-citizen-home.png`, `m3.3/07-updated-home.png` | EN |
| 3 | Citizen Home (Marathi & Hindi) | `docs/screenshots/m3.1/01b-citizen-home-marathi.png`, `m6.1/04-home-hindi.png` | MR, HI |
| 4 | Citizen Home (disconnected / offline) | `docs/screenshots/m6.1/02-home-disconnected.png` | EN |
| 5 | Citizen Home (large font `1.3×`) | `docs/screenshots/m6.1/09-home-font-scale-130.png` | EN |
| 6 | Voice complaint idle | `docs/screenshots/m3.3/01-voice-idle-centered.png`, `m3.2/06-voice-marathi.png`, `m6.1/08-voice-idle-hindi.png` | EN, MR, HI |
| 7 | Microphone permission rationale | `docs/screenshots/m3.2/02-mic-rationale.png` | EN |
| 8 | Recording in progress | `docs/screenshots/m3.2/03-recording.png` | EN |
| 9 | Recording playback | `docs/screenshots/m3.2/04-recorded-playback.png` | EN |
| 10 | Audio upload & transcription loading | `docs/screenshots/m3.2/07-transcription-loading.png` | EN |
| 11 | Transcript review (live STT) | `docs/screenshots/m3.2/08-live-transcription-success.png` | EN |
| 12 | Voice error & recovery | `docs/screenshots/m3.2/05-error-recovery.png` | EN |
| 13 | Text complaint (keyboard & MR) | `docs/screenshots/m3.1/03-compose-text-marathi.png`, `m3.1/03b-compose-with-keyboard.png`, `m6.1/11-compose-font-scale-130.png` | MR, EN |
| 14 | Unsent draft discard dialog | `docs/screenshots/m3.1/05-unsent-draft-dialog.png` | EN |
| 15 | Draft review & location correction | `docs/screenshots/m3.3/02-draft-review.png`, `m3.3/03-draft-edited-location.png`, `m3.3/08-review-marathi.png`, `m3.3/09-review-hindi.png` | EN, MR, HI |
| 16 | Submission loading | `docs/screenshots/m5.1/04-lost-response-after-commit.png` | EN |
| 17 | Submission success & replay | `docs/screenshots/m3.3/05-submission-success.png`, `m5.2/00-replay-clean-no-stale-hint.png` | EN |
| 18 | Manual triage result & detail | `docs/screenshots/m3.3/06-manual-triage-result.png`, `m3.4/03-detail-triage-restricted.png` | EN |
| 19 | My Tickets (history, filters, MR) | `docs/screenshots/m3.4/01-my-tickets.png`, `m3.4/02-my-tickets-filtered.png`, `m3.4/09-my-tickets-marathi.png` | EN, MR |
| 20 | Manual ticket lookup error | `docs/screenshots/m3.4/04-manual-lookup-error.png` | EN |
| 21 | Ticket details & timeline (EN, HI) | `docs/screenshots/m5.2/01-detail-add-details.png`, `m3.4/10-detail-hindi.png` | EN, HI |
| 22 | Awaiting confirmation / Resolved | `docs/screenshots/m3.4/05-detail-awaiting-confirm.png` | EN |
| 23 | Closed after confirmation | `docs/screenshots/m3.4/06-detail-confirmed-closed.png` | EN |
| 24 | Dispute / Reopen sheet & reopened | `docs/screenshots/m3.4/07-dispute-reopen-sheet.png`, `m3.4/08-detail-reopened.png` | EN |
| 25 | Additional details (`E01` 4-type form) | `docs/screenshots/m5.2/02-dynamic-form.png`, `m5.2/06-dynamic-form-marathi.png` | EN, MR |
| 26 | Dynamic validation error (`99 > 25`) | `docs/screenshots/m5.2/03-range-validation.png` | EN |
| 27 | Partial `HTTP 200` (`0`, `No`, gaps) | `docs/screenshots/m5.2/04-partial-http-200.png` | EN |
| 28 | Supplement save success | `docs/screenshots/m5.2/05-supplement-success.png` | EN |
| 29 | Pending submissions, discard & recovery | `docs/screenshots/m5.1/01-existing-pending-loaded.png`, `m5.1/02-risky-discard-dialog.png`, `m5.1/05-home-pending-banner.png`, `m5.1/05b-more-pending-badge.png`, `m5.1/06-pending-after-forcestop.png`, `m5.1/07-replayed-needs-recovery.png`, `m5.1/08-recovered-ticket-detail.png` | EN |
| 30 | More, Language sheet, Empty pending, `1.3×` | `docs/screenshots/m3.1/04-more-screen.png`, `m6.1/03-language-selector-sheet.png`, `m6.1/05-more-hindi.png`, `m6.1/06-pending-empty-hindi.png`, `m6.1/07-more-marathi.png`, `m6.1/10-more-font-scale-130.png` | EN, MR, HI |

---

## 2. Measured Taps per Core Citizen Task

Measured directly on `CPH2661` from `Home` (excluding text typing / speaking time and OS permission pop-up):

| # | Citizen Task | Exact Tap Path | Measured Taps | Notes |
| --- | --- | --- | --- | --- |
| 1 | Submit a text complaint | `Type your complaint` → tap text field → *(type)* → `Continue` → *(scroll)* `Submit complaint` | **4 taps** *(+ optional location = +1)* | Fast path is concise; Review adds 1 scroll when description + summary fill viewport. |
| 2 | Submit a voice complaint | `Speak your complaint` → mic button → `Stop` → `Transcribe voice note` → `Use this text in complaint` → `Continue` → `Submit complaint` | **7 taps** *(+1 first time for mic rationale)* | Includes two separate review steps (`Review transcript` then `Review complaint`). |
| 3 | Track an existing complaint | `Track a complaint` (or `My Tickets`) → tap ticket card | **2 taps** | Very fast for saved tickets. Manual lookup adds 4 taps (`Find with Ticket ID` → ID → Token → `Find ticket`). |
| 4 | Reopen an unresolved complaint | `My Tickets` → ticket card → *(scroll)* `Dispute resolution` / `Reopen complaint` → tap reason field → *(type)* → `Send feedback` | **5 taps** | Requires scrolling past metadata + `Confirm resolution` on `Resolved` tickets. |
| 5 | Recover a lost submission | `Home` banner `Review` *(or `More` → `Pending submissions`)* → `Retry safely` → `Recover access` | **3 taps** *(4 via `More`)* | Clear, safe, zero duplicate submissions. |
| 6 | Change interface language | `EN` header chip → tap `मराठी` / `हिन्दी` | **2 taps** | Very accessible from `Home`; takes 3 taps from non-Home tabs (`More` → radio button). |

---

## 3. Persona Evaluation

| Persona | Strengths Observed | Friction Observed (Evidence-Backed) |
| --- | --- | --- |
| **First-time smartphone user** | Calm navy/emerald hierarchy; prominent `Speak your complaint` and `Type your complaint` CTAs; bottom-nav icons + labels. | Cold launch shows a blank black screen (`m6.1/01`); unlabeled mic circle contradicts *"Press Record to start"* (`m6.1/08`); mic rationale + `Record` button appear simultaneously (`m3.2/02`). |
| **Rural Marathi-speaking citizen** | Full Devanagari layout, localized dates (`30 डिसें.`), native `मराठी` labels everywhere in navigation and sheets. | **Broken dotted-circle `अॅ` (`U+0905 U+0945`) rendering** in `More` (`m6.1/07`); status badge (`In progress`), priority (`HIGH`), and E01 policy prompts stay English. |
| **Elderly citizen (low digital literacy)** | High contrast (`#0F1F30`, `#526579`), 48dp touch targets, `font_scale 1.3×` scales cleanly without horizontal overflow (`m6.1/09–11`). | Small `Latest update` text outside card border; technical jargon (`Access tokens are never shown in logs`, `[AI-Assisted Estimate]`, `[GRV-00804] Routed to...`); `Dispute resolution` hidden below fold on `Resolved` tickets (`m3.4/05`). |
| **Hindi-speaking citizen** | Crisp Devanagari rendering (`m6.1/04–06`, `m6.1/08`), localized `Pending submissions` empty state (`सब कुछ अद्यतन है`). | English `In progress` & `HIGH` inside Hindi detail (`m3.4/10`); privacy line clipped by `BottomNav` (`m6.1/04`); `Complaint language` chip stays `English` after switching app language to Hindi (`m6.1/08`). |
| **Unstable connectivity citizen** | `ADR-017` E05 queue + capability probe prevents duplicates; honest `Outcome needs check` & `Restore access needed` states; zero silent data loss across `force-stop`. | Disconnected `Home` says **`Retry safely`** on a harmless GET refresh (`m6.1/02`); `View ticket` half-clipped behind `BottomNav` (`m3.3/05`); `@capacitor/network` briefly flickers `OFFLINE` during USB reconnect (tracked M6). |
| **Sensitive complaint citizen** | Neutral government-service aesthetic; no officer notes or private tokens leaked; clear local-only removal dialog (`m3.4` & `m5.1/02`). | Privacy reassurance in `More` mentions *"logs"* and *"access tokens"* rather than plain confidentiality language (`m6.1/10`). |
| **Multi-grievance citizen** | Search, status filter chips (`All`, `In progress`, `Confirm`, `Resolved`, `Closed`), newest-first 25 + `Load older tickets`, numeric ticket badge. | Filter chip **`Confirm`** is ambiguous (`Action needed` is clearer); raw `[GRV-00804]` repeated under card (`m3.4/01`); `8` badge sits tightly over ticket icon at `1.3×` (`m6.1/09`). |

---

## 4. Prioritized Findings (`P0`–`P3`)

### P0 — Critical Usability Blockers

*(Zero hard functional blockers remain after M3/M5 verification — all citizen core journeys complete safely with zero duplicate creation or data loss.)*

### P1 — Major Usability Problems

| ID | Screen | Screenshot | Observed Problem | Citizen Impact | Recommended Improvement | Complexity | Regression Risk | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **UX-01** | More (Marathi) & all MR strings | `m6.1/07-more-marathi.png` | `अ` + combining `ॅ` (`U+0905 U+0945`) renders broken dotted circle (`अ◌ॅपची`, `अ◌ॅक्सेस`) on Android. | Looks broken/untrustworthy to Marathi citizens across primary settings & privacy screens. | Replace all decomposed `अॅ` occurrences in `src/i18n/citizen.ts` with precomposed **`ॲ` (`U+0972`)** and add a unit test banning `\u0905\u0945`. | Low | Low | Zero dotted circles in MR screenshots on `CPH2661`; unit test prevents regression. |
| **UX-02** | App launch | `m6.1/01-app-launch-splash.png` | Cold launch displays a blank black screen before WebView renders. | Elderly/first-time users assume the app crashed or stalled. | Add proper AXIOM ZERO navy launcher icon + branded Android splash screen (`styles.xml` / adaptive icon). | Low–Med | Low | Cold launch renders branded navy splash immediately; zero black frame. |
| **UX-03** | Ticket Detail (MR/HI) & My Tickets (MR/HI) | `m3.4/10-detail-hindi.png`, `m3.4/09-my-tickets-marathi.png` | Lifecycle `StatusBadge` (`In progress`, `Resolved`, `Closed`, `Awaiting your confirmation`) and `priority` (`HIGH`/`MEDIUM`/`LOW`) remain English inside MR/HI UI. | Non-English citizens cannot tell whether their complaint is open, resolved, or needs action. | Map backend status/priority display labels via `i18n/citizen.ts` without modifying underlying status values sent to API. | Low | Low | 100% localized status & priority labels in EN/MR/HI; existing status logic untouched. |
| **UX-04** | Ticket Detail (`Resolved` / awaiting confirm) | `m3.4/05-detail-awaiting-confirm.png` | `Confirm resolution` fills viewport bottom while `Dispute resolution` is pushed below the fold behind `BottomNav`. | Citizens whose issue is *not* fixed may tap `Confirm resolution` mistakenly. | Make `Confirm` & `Dispute` sit together visibly (compact stacked or side-by-side layout above `BottomNav`) and increase scroll clearance. | Low | Med | Both actions visible together on `Resolved` tickets at `1.0×` scale without scrolling past `BottomNav`. |
| **UX-05** | Voice idle (EN/MR/HI) | `m6.1/08-voice-idle-hindi.png`, `m3.3/01-voice-idle-centered.png` | Centered green mic circle has **no visible text label**, while subtitle instructs *"Press Record to start"*. | First-time / elderly users may not recognize a bare icon button as the Record control. | Place a crisp short label (`Record` / `रेकॉर्ड` / `रिकॉर्ड`) directly beneath or inside the mic action button. | Low | Low | Mic button carries accessible visible label in EN/MR/HI without cluttering layout. |
| **UX-06** | Microphone rationale | `m3.2/02-mic-rationale.png` | Both `Allow microphone` (green) AND `Record` (green) render simultaneously while requesting permission. | Competing primary green buttons confuse users on which to press. | Hide or disable the `Record` button card while the permission rationale card is visible. | Low | Low | Exactly one primary CTA visible during mic permission prompt. |
| **UX-07** | Home / Draft Review / Result scroll clipping | `m6.1/04-home-hindi.png`, `m3.3/05-submission-success.png`, `m3.3/02-draft-review.png` | Bottom items (`privacyLine`, `View ticket`, `Edit complaint`) clip halfway behind the fixed `BottomNav`. | Feels unfinished; obscures actionable CTAs on initial viewport and at `1.3×` scale. | Increase `<main>` bottom padding (`pb-36` / `calc(96px + env(safe-area-inset-bottom))`) and tighten vertical spacing above the fold on `Home` & `Result`. | Low | Low | Zero clipped bottom text/buttons at `1.0×` and `1.3×` font scale across all tabs. |
| **UX-08** | Home / My Tickets disconnected | `m6.1/02-home-disconnected.png`, `m6.1/04-home-hindi.png` | Read-only ticket refresh error button says **`Retry safely`**, overusing transactional jargon. | Creates anxiety ("was something sent?") on a harmless refresh. | Use plain `Refresh` / `Try again` (`पुन्हा प्रयत्न करा` / `फिर से प्रयास करें`) for read-only GET retries; reserve `Retry safely` strictly for E05 submission retries. | Low | Low | Distinct action labels for read refresh vs idempotent submission retry. |

### P2 — Visual & Interaction Improvements

| ID | Screen | Screenshot | Observed Problem | Citizen Impact | Recommended Improvement | Complexity | Regression Risk | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **UX-09** | Submission Result & My Tickets | `m3.3/05-submission-success.png`, `m3.4/01-my-tickets.png` | Technical prefixes `[AI-Assisted Estimate]` and `[GRV-00804] Routed to...` appear in citizen copy. | Confusing bureaucratic/AI jargon; ticket ID duplicated right below card. | Strip leading `[GRV-xxxxx]` / `[AI-Assisted Estimate]` tokens cleanly for **display only** (never mutate stored data) and place latest update inside the card footer. | Low | Low | Clean human-readable card copy with zero bracketed prefixes. |
| **UX-10** | More (`Privacy & safety`) | `m6.1/10-more-font-scale-130.png`, `m6.1/05-more-hindi.png` | Copy reads *"Access tokens are never shown in logs."* | Developer terminology lowers citizen comprehension. | Rewrite to plain language: *"Your private complaint details are protected on this device and never shared publicly."* (EN/MR/HI). | Low | Low | Zero mentions of `logs` or `access tokens` in ordinary citizen copy (except authenticated manual lookup). |
| **UX-11** | My Tickets filters | `m3.4/01-my-tickets.png` | Status filter chip says `Confirm` (ambiguous — confirm what?). | Unclear whether it means "confirmed/closed" or "awaiting my confirmation". | Rename to `Action needed` / `Awaiting reply` (`पुष्टी बाकी` / `पुष्टि बाकी` already clearer in MR/HI). | Low | Low | Unambiguous filter label across EN/MR/HI. |
| **UX-12** | BottomSheet focus ring | `m3.4/07-dispute-reopen-sheet.png` | Opening a `BottomSheet` puts a bright green focus ring around the `X` close button. | Visually distracting on touch devices; draws attention to closing instead of acting. | Focus the sheet heading/container (`tabIndex={-1}`) on open instead of `Close sheet` (keep keyboard Tab trap intact). | Low | Low | Accessible focus preserved without visible ring on `X` button when opened by touch. |
| **UX-13** | Voice recording screen | `m3.2/03-recording.png` | Large empty canvas below `Recording... 00:03 / 02:00` card. | Feels sparse; no guidance on what to mention while speaking. | Add a calm compact prompt chip below the active timer: *"Mention what happened and the nearest landmark."* | Low | Low | Active recording screen guides first-time speakers without noisy animation. |
| **UX-14** | Voice transcript review | `m3.2/08-live-transcription-success.png` | `Review transcript` wraps next to two-line `Detected language: English` pill. | Slightly cramped header inside card. | Put `Detected language` as a single-line compact chip (`English`) beside the heading (`flex-wrap`). | Low | Low | Single-line balanced header at `360px` width and `1.3×` scale. |
| **UX-15** | Compose (`Area or landmark`) | `m6.1/11-compose-font-scale-130.png` | Placeholder `e.g. Station Road, near Bus Stand` clips to `Bus Stan` at `1.3×`. | Looks truncated on large-font devices. | Shorten placeholder to `e.g. Station Road` (EN/MR/HI concise equivalents). | Low | Low | Zero placeholder clipping at `1.3×` on `360px` width. |
| **UX-16** | Draft Review | `m3.3/02-draft-review.png` | `Summary` box duplicates `Complaint text to submit` verbatim when unchanged. | Unnecessary visual repetition and vertical scroll. | Hide `Summary` card when normalized `aiSummary` equals `edits.normalizedText` verbatim. | Low | Low | Duplicate summary suppressed cleanly; distinct AI summaries still shown. |
| **UX-17** | BottomNav badge at `1.3×` | `m6.1/09-home-font-scale-130.png` | Red count badge (`8`) overlaps tightly on the ticket icon when font scale increases. | Slight visual crowding on small/scaled screens. | Offset badge cleanly (`-top-1.5 -right-2.5`) with subtle white ring border (`ring-2 ring-white`). | Low | Low | Badge cleanly separated from icon at `1.0×` and `1.3×`. |

### P3 — Optional Enhancements

| ID | Screen | Screenshot | Observed Problem | Recommended Improvement | Complexity | Regression Risk | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **UX-18** | Compose (Voice/Text) | `m6.1/08-voice-idle-hindi.png` | Switching interface language to Hindi leaves `Complaint language` chip on `English`. | Pre-sync initial `complaintLanguage` *only* before the user manually edits or chooses a complaint language (keep independent after first choice). | Low | Low | First-time Hindi/Marathi users start in matching complaint language; manual overrides stay independent. |
| **UX-19** | USB / Network reconnect | `m6.1/02-home-disconnected.png` | `@capacitor/network` briefly flickers offline during USB re-enumeration. | Add small debounce (`800ms`) before flashing offline banner during transient link transitions. | Low | Low | No false offline flash on brief network handoff. |
| **UX-20** | Voice & Text flow | — | Voice path takes 7 taps (2 separate review screens). | Offer an optional secondary shortcut `"Continue to submit"` directly after reviewing transcript when no edits remain (no auto-submit). | Med | Med | Reduces voice submission from 7 → 6 taps without bypassing confirmation. |

---

## 5. Measured Observations vs Behavioral Assumptions

- **Measured observations (verified directly on `CPH2661` / code):**
  - Tap counts in Section 2, `अ◌ॅ` dotted-circle rendering in `m6.1/07-more-marathi.png`, black launch frame in `m6.1/01-app-launch-splash.png`, clipped bottom CTAs in `m3.3/02`, `m3.3/05`, `m6.1/04`, `m6.1/11`, `font_scale 1.3×` zero horizontal overflow in `m6.1/09–11`, English `In progress`/`HIGH` in `m3.4/10`, unlabeled mic button in `m6.1/08`, focus ring on `X` in `m3.4/07`, competing green buttons in `m3.2/02`, and literal `[GRV-00804]`/`[AI-Assisted Estimate]` prefixes.
- **Behavioral assumptions (to validate with real citizens in field testing / M7):**
  - That rural/elderly citizens prefer speaking over typing when starting a complaint.
  - That showing `Confirm` & `Dispute` simultaneously reduces accidental closures.
  - That removing technical terms (`logs`, `access tokens`, `Routed to`) increases citizen trust and completion rate.

---

## 6. M6.2 Implementation Status (`P1` Findings + Part 8 E05 Safety Fix)

All eight `P1` findings were addressed on `feat/mobile-polish` and verified with automated tests (`91/91 PASS`), production bundle leak scan, and physical `CPH2661` screenshots (`docs/screenshots/m6.2/`):

| ID | Status | Commit | Before Screenshot | After Verification / Screenshot |
| --- | --- | --- | --- | --- |
| **UX-01** | `FIXED` (`PASS`) | `f9ca499` | `m6.1/07-more-marathi.png` | `m6.2/04-more-marathi-fixed.png` — all 14 decomposed `अॅ` (`U+0905 U+0945`) replaced with precomposed `ॲ` (`U+0972`); regression unit test added. Zero dotted circles on `CPH2661`. |
| **UX-02** | `FIXED` (`PASS`) | `10da60e` | `m6.1/01-app-launch-splash.png` | `m6.2/02a-splash-150ms.png`, `m6.2/01b-app-drawer-icon.png` — AXIOM ZERO adaptive icon (navy `#0F1F30` + white/emerald chevron + monochrome themed layer + legacy PNGs, Capacitor robot deleted) and branded `Theme.SplashScreen` (`SplashScreen.installSplashScreen`). Zero artificial delay, zero black flash. |
| **UX-03** | `FIXED` (`PASS`) | `f9ca499` | `m3.4/10-detail-hindi.png` | `m6.2/08-detail-resolution-question-mr.png`, `m6.2/09-detail-resolution-question-hi.png` — `StatusBadge` lifecycle (`Submitted`/`In Progress`/`Pending Citizen Confirmation`/`Resolved`/`Closed`), `triage-hold`, and `priority` (`LOW`–`CRITICAL`) localized in EN/MR/HI while keeping raw backend enums untouched. |
| **UX-04** | `FIXED` (`PASS`) | `f9ca499` | `m3.4/05-detail-awaiting-confirm.png` | `m6.2/07-detail-resolution-question-en.png`, `08-...-mr.png`, `09-...-hi.png`, `10-detail-font-scale-130.png` — direct question card placed above metadata with equal-prominence `Yes, it's fixed` (`primary`) & `No, it's still unresolved` (`danger-outline`), responsive stacking, confirm dialog & dispute sheet intact, reopen-only on `Closed`. |
| **UX-05** | `FIXED` (`PASS`) | `f9ca499` | `m6.1/08-voice-idle-hindi.png` | `m6.2/05-voice-idle-labeled-hi.png` — crisp visible localized label (`Record` / `रेकॉर्ड` / `रिकॉर्ड`) directly beneath the centered emerald mic circle inside the same accessible button (`aria-label`). |
| **UX-06** | `FIXED` (`UNIT PASS` / `DEVICE NOT TESTED`) | `f9ca499` | `m3.2/02-mic-rationale.png` | `VoiceIntakePanel.tsx` hides the competing `VoiceRecorder` card during `showRationale` (single `Allow microphone` CTA + `Cancel`, duplicate requests blocked). Verified via RTL unit test (`M62Usability.test.tsx`). Physical `CPH2661` re-capture blocked because ColorOS rejects `adb shell pm revoke` (`REVOKE_EXIT=255`, `USER_SET`). |
| **UX-07** | `FIXED` (`PASS`) | `f9ca499` | `m6.1/04-home-hindi.png`, `m6.1/11-compose-font-scale-130.png` | `m6.2/03-home-en-bottom-clear.png`, `03b-home-en-scrolled-bottom.png`, `07b-detail-en-metadata.png`, `10-detail-font-scale-130.png`, `12-home-font-scale-130-scrolled.png` — switched `BottomNav` to non-fixed `shrink-0` flex child inside `h-dvh overflow-hidden flex flex-col` with `min-h-0` on `<main>` and clean `pb-6`. Zero clipping at `1.0×` and `1.3×`. |
| **UX-08** | `FIXED` (`PASS`) | `f9ca499` | `m6.1/02-home-disconnected.png` | `m6.2/03-home-en-bottom-clear.png`, `03b-home-en-scrolled-bottom.png` — read-only GET refresh uses `Try again` (`पुन्हा प्रयत्न करा` / `फिर से प्रयास करें`), unsent offline complaint uses `Send complaint` (`तक्रार पाठवा` / `शिकायत भेजें`), verified idempotent retry reserves `Retry safely`, lost credentials use `Recover access`, and unprotected uncertain submissions hide retry. |
| **Part 8 (E05 `OFF→ON`)** | `FIXED` (`PASS`) | `1d99086` | — | Added `originalAttemptProtected?: boolean` persisted before first `POST /api/grievances`. Verified against isolated SQLite DB: `E05=OFF` commit `GRV-00801` (`idempotency_keys=0`) → restart `E05=ON` same DB → naive retry duplicates (`802/2`), fixed client fails closed (`E05_ORIGIN_UNPROTECTED`, zero POST, `801/1`). |

---

## 7. Proposed M6.3–M6.4 Roadmap (Remaining `P2`/`P3` Items)

- **M6.3 — P2 Copy Polish, Interaction & Accessibility Refinements**
  - `UX-09` & `UX-10`: Strip display-only `[GRV-xxx]`/`[AI-Assisted Estimate]` prefixes & rewrite `Privacy & safety` without jargon.
  - `UX-11`: Rename `Confirm` filter chip to `Action needed`.
  - `UX-12`: Stop `BottomSheet` auto-focusing the `X` close button on open.
  - `UX-13`–`UX-17`: Active recording guidance chip, balanced transcript header, concise location placeholder, duplicate summary hiding, and crisp `BottomNav` badge offset.
- **M6.4 — Completed (`5ef8966`)**
  - `UX-18`: Default complaint language follows interface language until manually overridden or a saved draft hydrates.
  - `UX-19`: `800ms` offline-flicker debounce in `subscribeNetworkState()` (online emits immediately; unit-tested).
  - `UX-20`: Optional 6-tap voice path (`Continue to review` → Draft Review → explicit Submit; zero auto-submit; preserves replace dialog when typed text exists).
- **Remaining before public launch (`docs/RELEASE_CHECKLIST.md`):**
  - Fresh-install `CPH2661` verification of `UX-06` mic rationale, permanent denial redirect, human MR/HI/mixed STT, 30s+ handset mic soak, browser `/console` visual check, branch reconciliation (`feat/mobile-polish` → `develop` → `main`), production HTTPS env vars, and release signing keystore.
