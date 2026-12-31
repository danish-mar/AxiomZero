# AXIOM ZERO Mobile — API Contracts (Source-Verified M0)

**Verified directly against Python source** in `agentic-ai-grievance-demo` (`src/demo_zero/web.py`, `src/demo_zero/extensions/http.py`, `src/demo_zero/extensions/governance/*.py`, `src/demo_zero/extensions/intelligence/routes.py`, `src/demo_zero/config.py`).

`docs/ANDROID_API_SPEC.md` (untracked reference in backend repo) was cross-checked line by line; discrepancies are noted below.

---

## 1. Base URL, Request Limits & Errors

- **Debug / USB (`adb reverse`):** `http://127.0.0.1:5050`
- **Android Emulator:** `http://10.0.2.2:5050`
- **Release:** HTTPS and approved destinations only.
- **Global upload limit (`MAX_CONTENT_LENGTH`):** `10 MB` (`HTTP 413`).
- **Text limit (`MAX_TEXT_CHARS`):** `2000` characters for `raw_text`, `text`, and `normalized_english`. *(Note: web citizen UI displays `0 / 1000`.)*
- **Rate limit:** `20 req / 60s` per client IP on `POST /api/intake` and `POST /api/grievances` (`HTTP 429`).
- **Audio MIME types (`ALLOWED_AUDIO_MIMES`):** `audio/webm`, `audio/wav`, `audio/x-wav`, `audio/mpeg`, `audio/mp4`, `audio/ogg`, `audio/m4a`, `audio/x-m4a` (mimetype normalized before `;`).
- **Evidence photo formats (`E04`):** `JPEG`, `PNG`, `WEBP` (validated via magic bytes, `5 MB` cap per file).
- **Error JSON shape:** `{ "error": "<message>", "request_id"?: "<hex>" }` across `400`, `401`, `403`, `404`, `409`, `413`, `422`, `429`, `500`, `502`, `503`.

---

## 2. Authentication Headers & Route Isolation

| Header | Scope | Rules |
| --- | --- | --- |
| *(None)* | Public routes | `/api/meta`, `/api/console/summary`, `/api/categories`, `/api/departments`, `/api/intake`, `/api/intake/draft`, `POST /api/grievances`, `/api/governance/drafts*`, `/api/governance/recover`, `/api/governance/intake/schema` |
| `X-Ticket-Token` *(or `?token=`)* | Citizen ticket routes | `GET /api/grievances/<id>`, `POST /confirm` (**citizen only**), `POST /dispute` (**citizen only**), `POST /api/governance/grievances/<id>/supplement` |
| `X-Officer-Token` | Officer routes | Queue, history, groups, work orders, overdue, audits, assign, status, bench, `/api/{module}/status`, `/api/{module}/panel`, all E02/E03/E04/E06/E07/E05-reminders, E01 policy admin, clock advance |
| `Idempotency-Key` | `POST /api/grievances` | Optional header (or `idempotency_key` body field). Only active when backend E05 is enabled. |

> **Security invariant:** Never attach `X-Officer-Token` to citizen requests. Never attach unrelated ticket tokens.

---

## 3. Core Endpoints (`src/demo_zero/web.py`)

### Metadata & Reference (Dynamic CSV-Backed)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/meta` | Public | `{ seeded, intake_model, decision_backend, has_xkiro, has_gemini, has_langfuse, embedding_backend, embedding_error, officer_auth_required, top_breaches }` |
| `GET` | `/api/console/summary` | Public | Counts (`?data_origin=`), backend/embedding/langfuse flags, `version` |
| `GET` | `/api/categories` | Public | `{ items: [...] }` — **never hardcode category IDs** |
| `GET` | `/api/departments` | Public | `{ items: [...] }` — **never hardcode department IDs** |

### Citizen Intake & Tracking
| Method | Path | Auth | Status Codes & Notes |
| --- | --- | --- | --- |
| `POST` | `/api/intake` (`POST /api/intake/draft`) | Public | JSON `{ text, use_intake }` or multipart `audio` file. Returns `200`, `400` (missing/oversized/unsupported MIME/no STT key), `422` (`IntakeIncompleteError` — transcript too long/unclear), `429`, `502`. |
| `POST` | `/api/grievances` | Public (`Idempotency-Key` optional) | Returns `201` on new ticket (includes `access_token`, `triage_pending`, nullable `category`/`department`). **When E05 is enabled**, identical replay returns **`200`** with `{ grievance_id, status, review_queue, department_id, due_date, idempotency_key, replayed: true }` (**NO `access_token`!**); mismatched payload with same key returns `409`. Backend hashes `{ raw_text, normalized_english, broad_location_taluka, broad_location_locality, answers }`. |
| `GET` | `/api/grievances/<id>` | `X-Ticket-Token` or `X-Officer-Token` | Citizen schema omits officer/internal fields & redacts unrelated ticket refs. Officer schema excludes `access_token_hash` and adds `allowed_officer_transitions` & `unclassified`. |
| `POST` | `/api/grievances/<id>/confirm` | **Citizen token only** | `200` updated ticket, `409` invalid transition or E03/E04 completion gate (`"An officer still needs to finish work on this ticket."`). |
| `POST` | `/api/grievances/<id>/dispute` | **Citizen token only** | Body `{ reason }`. `200` updated ticket, `409` invalid transition. |

### Citizen Photos & Videos (`src/demo_zero/video_uploads.py`, verified at backend `ea5fdbb`)
| Method | Path | Auth | Status Codes & Notes |
| --- | --- | --- | --- |
| `POST` | `/api/grievances/<id>/videos` | `X-Ticket-Token` or officer | Multipart field `file` (or `video`). JPG/PNG/WebP photos and MP4/WebM/MOV videos; extension, MIME and magic bytes must agree. `201` item, `400` invalid file, `401`, `413` over `10 MB` for the **whole request**. No idempotency key. |
| `GET` | `/api/grievances/<id>/videos` | `X-Ticket-Token` or officer | `{ grievance_id, items: [{ video_id, original_filename, mime_type, format, size_bytes, sha256, uploaded_by, created_at, url }] }` |
| `GET` / `DELETE` | `/api/grievances/<id>/videos/<video_id>` | `X-Ticket-Token` or officer | Stream or delete one file. Mobile uses `GET` to show saved photos and videos; it never deletes. |

> The route name says `videos`, but it stores photos too (photo support arrived with backend PR #70).

### Officer Console & Operations (`X-Officer-Token`)
| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/api/officer/me` | `{ officer_id }` — token verification |
| `GET` | `/api/queue` / `/api/grievances` | `?limit=&status=&review_queue=&sla_alert=&group_id=&search=&priority=&data_origin=` (`limit` max 200) |
| `GET` | `/api/grievances/history` | `?q=&category_id=&status=&limit=` |
| `GET` | `/api/console/groups` | `?status=` |
| `GET` | `/api/console/work-orders` | `?event_type=&limit=` |
| `GET` | `/api/console/overdue` | `?limit=` (includes held tickets past `triage_limit_hours` when E07 ON) |
| `GET` | `/api/audits` / `/api/audit-logs` | `?limit=` |
| `PATCH` | `/api/grievances/<id>/assign` | `{ category_id?, department_id?, assignee? }` (`category_id` completes manual triage; else `department_id` required) |
| `PATCH` | `/api/grievances/<id>/status` | `{ status, resolution_text? }` (`409` invalid transition) |
| `PATCH` | `/api/groups/<group_id>` | `{ action: "APPROVE" | "SPLIT", ... }` |
| `POST` | `/api/work-orders` | `{ grievance_id, department_id, event_type, note? }` (`201`) |
| `POST` | `/api/bench` | Benchmark helper |

---

## 4. Extension Endpoints (`E01`–`E07`)

> **Important correction:** `GET /api/{module}/status` and `GET /api/{module}/panel` **BOTH require `X-Officer-Token`**. Do NOT call them for unauthenticated citizen feature discovery.
> Blueprint flag groupings in `extensions/http.py`:
> - `intelligence`: `("E02", "E06")`
> - `governance`: `("E01", "E07")`
> - `operations`: `("E03", "E04", "E05")`
>
> Note that E05's draft/recover endpoints are mounted under `/api/governance/*`, while E05 reminders and E07 escalations are mounted under `/api/intelligence/*`.

### Governance (`/api/governance`)
- `GET /policies` (`E01`, Officer)
- `POST /policies/activate` (`E01`, Officer)
- `GET /intake/schema?category_id=&taluka=` (`E01`, Public)
- `POST /grievances/<id>/supplement` (`E01`, Citizen or Officer)
- `POST /clock/advance` (`E01` or `E07`, Officer)
- `POST /drafts` (`E05`, Public) → `201`
- `GET /drafts/<draft_id>` (`E05`, Public) → `200` / `404`
- `POST /recover` (`E05`, Public) → `{ idempotency_key, recovery_nonce }` → `200 { grievance_id, access_token }` (rotates token) or `403`

### Operations (`/api/operations` — all Officer-only)
- `GET /grievances/<id>/tasks` (`E03`)
- `POST /grievances/<id>/tasks` (`E03`) → `201`
- `PATCH /tasks/<task_id>/status` (`E03`) → `403` non-senior unfreeze, `409` blocked/cycle
- `PUT /tasks/<task_id>/dependencies` (`E03`)
- `POST /tasks/<task_id>/transfer` (`E03`) → `409` freeze
- `GET /grievances/<id>/evidence` (`E04`)
- `POST /grievances/<id>/evidence` (`E04`) → multipart `evidence_mode`, `work_note`, `before_photo`, `after_photo` (or JSON note-only) → `201`
- `POST /evidence/<submission_id>/review` (`E04`) → `403` self-review forbidden (second-person rule)
- `GET /evidence/<submission_id>/photo/<side>` (`E04`) → binary image (`before` | `after`), `Cache-Control: no-store`

### Intelligence (`/api/intelligence` — all Officer-only, auth checked BEFORE flag `404`)
- `GET /grievances/<id>/security-events` (`E02`) — metadata only, never raw attack text
- `POST /hotspots/detect` (`E06`)
- `GET /hotspots?status=` (`E06`)
- `POST /hotspots/<proposal_id>/review` (`E06`)
- `GET /grievances/<id>/escalations` (`E07`)
- `GET /grievances/<id>/reminders` (`E05`)

---

## 5. Known Backend Limitations (Document Only — No Backend Edit)

1. `serialize_citizen_ticket()` omits `missing_fields` / `missing_fields_json`.
2. `GET /api/{module}/panel` & `/status` require officer auth (no public capability endpoint).
3. `POST /api/grievances` idempotent replay (`200`) omits `access_token`; recovery requires `POST /api/governance/recover` with `recovery_nonce` (E05 only).
4. `web.py` binds `127.0.0.1` without CORS headers.
5. Voice STT requires `GEMINI_API_KEY` or `SARVAM_API_KEY` on backend; no local offline STT fallback exists.
6. The officer `/console` page has no UI for citizen photos and videos (checked at `ea5fdbb`). Officers can only reach them through the API.

## Live call and media removal (`extensions` `10c2fc0`)

| Route | Auth | Notes |
| --- | --- | --- |
| `GET /api/call/status` | public | `{configured, model, api_version, transport}`; `404` on older versions |
| `POST /api/call/session` | public | `201 {interactionId, authToken, ...}`; `503` without an API key. No rate limit was found, and each call uses the paid AI service |
| `DELETE /api/grievances/{id}/videos/{video_id}` | `X-Ticket-Token` | `200 {deleted: true}`; `404` if already removed |

`transport` says `webrtc`, but the website and this app both use the WebSocket endpoint `v1beta/interactions/live`.
