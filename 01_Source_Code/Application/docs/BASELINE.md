# AXIOM ZERO Mobile — M0 Baseline Audit

**Status:** Phase M0 (reconciled baseline & documentation) — zero files modified in backend repository.  
**Read-only backend repository:** `agentic-ai-grievance-demo`  
**Mobile repository:** `axiom-zero-mobile`

---

## 1. Backend Git Baseline Comparison (Read-Only Verified)

| Ref | Commit | Relationship | Notes |
| --- | --- | --- | --- |
| Local `extensions` HEAD | `53585aa` | **7 commits behind** `origin/extensions` | Runtime checkout (`feat(d5): add 4-CSV + Minecraft voxel chunk-builder animation on activate`). Untracked local docs preserved: `AXIOM-ZERO-Branching-Runbook.md`, `docs/ANDROID_API_SPEC.md`. |
| `origin/extensions` (feature-parity reference) | `9af41e5` | Tip of `extensions` (`0` ahead, `7` behind from `53585aa`) | `feat(d5): Apple light frosted-glass theme for RAG policy builder`. |
| `origin/main` | *(core only)* | Pre-extension base | Core portal & console only (`index.html`, `console.html`, `tailwind.js`). |

### Exact Diff: `53585aa..9af41e5`
All 7 intervening commits are **UI-only** (`2 files changed, 416 insertions(+), 151 deletions(-)`):
- `src/demo_zero/static/extensions/governance.js`
- `src/demo_zero/templates/console.html`

**Zero Python, route, schema, auth, or API contract changes** exist between `53585aa` and `9af41e5`. Commits include:
- `d31a87d` — smooth Bezier sparklines & age bands
- `8705dd6` — full-width readable KPI trend charts
- `22c1d42`, `ef5b67f`, `0ed906e`, `26e0ce5`, `9af41e5` — D5 RAG policy builder 4-CSV UI & frosted-glass styling

---

## 2. Frontend Assets Audited

| File | Role | Present on `main`? |
| --- | --- | --- |
| `src/demo_zero/templates/index.html` | Citizen intake & tracking UI | Yes |
| `src/demo_zero/templates/console.html` | Officer dashboard & queue UI | Yes |
| `src/demo_zero/static/tailwind.js` | Local Tailwind runtime bundle | Yes |
| `src/demo_zero/static/extensions/loader.js` | Dynamic extension module loader | No (`extensions` only) |
| `src/demo_zero/static/extensions/governance.js` | E01 policies, E05 drafts/recovery, RAG policy builder UI | No (`extensions` only) |
| `src/demo_zero/static/extensions/operations.js` | E03 tasks, E04 evidence upload/review UI | No (`extensions` only) |
| `src/demo_zero/static/extensions/intelligence.js` | E02 security events, E05 reminders, E06 hotspots, E07 escalations UI | No (`extensions` only) |

### Key Findings
- Zero Jinja template expressions (`{{ }}` / `{% %}`) inside citizen/officer body markup — purely HTML/CSS/JS consuming `/api/*`.
- Brand palette extracted directly from `index.html` and `console.html`:
  - Navy `#0f1f30`, Emerald `#1f6b56` / `#1f7a5c`, Soft Emerald `#e6f4ee`, Canvas `#eef3f7` / `#f4f6f8`, Amber `#c26d09`, Red `#b42318`.
- Language selector supports `en` (English), `mr` (मराठी), `hi` (हिन्दी), and `mixed` (Minglish).
- Web citizen textarea displays `0 / 1000`, while backend enforces `MAX_TEXT_CHARS = 2000`.
- Mobile web screenshot confirms horizontal overflow on a `412×915` viewport, validating the need for dedicated mobile-first layouts.

---

## 3. Sanitized Baseline Screenshots

Captured against an **isolated temporary SQLite DB** (`800` seeded synthetic CSV records, `local-ngram-256` embeddings, deterministic local stub classifier, zero external API keys, zero credentials displayed):

- [citizen-portal-desktop.png](screenshots/citizen-portal-desktop.png) — Citizen portal (`1440×960`)
- [citizen-portal-mobile.png](screenshots/citizen-portal-mobile.png) — Citizen portal (`412×915`, illustrates web horizontal overflow)
- [officer-console-desktop.png](screenshots/officer-console-desktop.png) — Officer console public overview (`1440×960`, locked queue requiring officer token)

---

## 4. Environment & M1 Constraints Verified

- **Backend host binding:** `src/demo_zero/web.py:976` binds `app.run(host="127.0.0.1", port=port, debug=False)`.
- **No CORS headers:** `web.py` `@app.after_request` sets `X-Content-Type-Options`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`, with no `Access-Control-Allow-Origin`.
  - **Mobile mitigation:** Capacitor native HTTP (`CapacitorHttp`) bypasses WebView CORS.
  - **Browser dev mitigation:** Vite dev proxy forwards `/api` to the configured laptop server.
  - **Physical-device dev mitigation:** USB `adb reverse tcp:5050 tcp:5050` using `http://127.0.0.1:5050` (emulator: `http://10.0.2.2:5050`).
- **Node/npm:** Ready (versions recorded in `package-lock.json` and `PROGRESS.md`).
- **Android SDK:** Present locally (`platforms/android-37.0`, `build-tools/36.0.0`, `platform-tools/adb.exe`), `cmdline-tools` empty, `ANDROID_HOME` unset in default shell.
- **JDK:** Global JDK is 26.0.1; project-local JDK 17/21 compatibility verified during M1.
- **Backend repository safety:** Never run `scripts/start_demo.ps1` blindly (it terminates processes listening on the configured port and supports `-Reseed` deletion of `demo_zero.db`). Always use an isolated DB outside the backend repo for testing.
