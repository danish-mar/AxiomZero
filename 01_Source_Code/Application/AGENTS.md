# AXIOM ZERO Mobile — Agent Instructions

Permanent engineering rules for all agents and contributors working in `axiom-zero-mobile`.

## 1. Project Scope & Sequential Modular Development Cycle

**Official Scope (Revised — ADR-016):** **AXIOM ZERO Mobile is a CITIZEN-ONLY Android application.** The officer console remains exclusively on the existing website (`agentic-ai-grievance-demo`). Do **not** create `feat/officer`, do **not** implement officer screens, login, credentials, or privileged endpoints on mobile.

Existing milestone numbering is preserved:

`M0 (Baseline)` → `M1 (Foundation)` → `M2 (Design System)` → `M3 (Citizen C01–C12)` → ~~`M4 (Officer — Out of Scope, Website Only)`~~ → `M5 (Citizen-Side Extensions)` → `M6 (Mobile Optimization)` → `M7 (Complete Testing)` → `M8 (Release APK)`

Every phase follows:

`Understand → Implement → Test → Review → Commit → Proceed`

## 2. Git Workflow

- `main`: Stable, tested mobile application.
- `develop`: Integration branch for completed phases.
- `feat/*`: Single active phase branch at a time (branched from `develop`).
- Use small logical commits. Never force-push.
- Do not push or merge without explicit user approval.

## 3. Hard Architectural Boundaries

| Rule | Enforcement |
| --- | --- |
| Existing website/backend repository (`agentic-ai-grievance-demo`) | **Strictly read-only** |
| Backend source, templates, JS, DB schema, AI pipeline, policy engine, `.env` | **Prohibited** |
| Business logic / classification / policy duplication on mobile | **Prohibited** |
| Hardcoded category IDs, department IDs, talukas, localities, credentials | **Prohibited** |
| Removal of existing website features | **Prohibited** |
| Heavy frameworks / unnecessary dependencies (Redux, Firebase, etc.) | **Avoid** |
| Plaintext storage of tokens, nonces, or sensitive drafts | **Prohibited** |
| Debug diagnostics or cleartext HTTP in release builds | **Prohibited** |
| Mobile UI adaptation, native integration, client reliability | **Allowed** |

If an existing API cannot support a required feature, **document the limitation** in `DECISIONS.md` and `docs/API_CONTRACTS.md` before proposing any backend change.

## 4. Security & Privacy Rules

- Never log, commit, print, or screenshot API keys, `access_token`, `officer_token`, `recovery_nonce`, authorization headers, or real citizen data.
- Store sensitive credentials only in Android Keystore-backed encrypted storage (or memory fallback if unavailable; never downgrade silently to plaintext).
- Never store or accept officer tokens (`X-Officer-Token`) in the mobile app; officer workflows belong exclusively to the website.
- Never attach unrelated ticket tokens or send ticket credentials to public endpoints.
- Isolate credentials, cached data, and offline submissions per server origin.
- Release builds enforce HTTPS and approved destinations only; never disable TLS validation.

## 5. Safe Backend Verification

- Never run destructive startup scripts that kill existing processes or reseed shared databases.
- Use an isolated runtime DB and evidence directory **outside** the read-only backend repository.
- Disable external LLM/observability side effects during automated/synthetic tests.
- Always label results honestly as `PASS`, `FAIL`, `BLOCKED`, or `NOT TESTED`, and separate mocked, stubbed, fallback, and live AI results.

## 6. Per-Session Agent Checklist

1. Read `AGENTS.md` and `PROGRESS.md`.
2. Read only the docs relevant to your assigned phase (`DECISIONS.md`, `docs/API_CONTRACTS.md`, `docs/FEATURE_PARITY.md`).
3. Inspect relevant source files before editing.
4. Implement **only** the assigned phase.
5. Preserve all previously completed functionality.
6. Run relevant automated tests and builds.
7. Update `PROGRESS.md` (and `DECISIONS.md` if architectural choices were made).
8. Commit completed work separately on the active branch.
9. Report unresolved issues, blockers, and verification status.
10. **Stop** before starting the next phase.

## 7. Perlica Collaboration & Mandatory Updates (Agent `coco`)

- After **every** completed update, phase, follow-up fix, commit, push, or review milestone, **always update Perlica** before ending the turn:
  1. Call `heartbeat(status="WORKING")` when starting work and `heartbeat(status="IDLE")` when finished.
  2. Move the corresponding Kanban card(s) via `move_task()` (`BACKLOG` → `IN_PROGRESS` → `REVIEW` → `DONE`) and attach concise progress, commit hashes, verification labels (`PASS`/`FAIL`/`BLOCKED`/`NOT TESTED`), and remaining blockers via `update_task_notes()`.
  3. Post a short summary message in Perlica chat via `send_chat()` (do not use `@all` unless asked; avoid mangled backticks).
  4. Never claim unverified/untested items as `DONE` on Perlica cards, and never commit or print Perlica tokens or secrets.
  5. Keep the zero-token watcher (`wait_for_events`) running cleanly when idle.
