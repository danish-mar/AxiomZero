# Environment Configuration

> **Important:** No `.env` file is committed to this repository for security reasons. Copy the provided `.env.example` files and fill in your own API keys before running either app.

- **Website & API template:** `01_Source_Code/Website/.env.example` → copy to `01_Source_Code/Website/.env`
- **Android / Mobile templates:** `01_Source_Code/Application/.env.example` → copy to `01_Source_Code/Application/.env` (and `.env.production.example` for release builds)

All values below are safe placeholders.

## Core LLM & Voice
| Variable | Purpose | Example / Default |
|---|---|---|
| `XKIRO_API_KEY` | Intake & normalization LLM API key | *(required for live LLM)* |
| `XKIRO_BASE_URL` | OpenAI-compatible or Gemini endpoint | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `XKIRO_MODEL` | Intake model ID | `gemini-3.1-flash-lite` |
| `GEMINI_API_KEY` | Gemini key for decision fallback, STT, embeddings, and **Vaani (`/call`)** | *(required for live voice)* |
| `VOICE_STT_MODEL` | Speech-to-text model | `gemini-3.1-flash-lite` |
| `SARVAM_API_KEY` | Optional Indic ASR fallback | *(blank)* |
| `SARVAM_STT_MODEL` | Sarvam STT model | `saaras:v4` |

## Decision Engine & Embeddings
| Variable | Purpose | Default |
|---|---|---|
| `DECISION_BACKEND` | `laya` (local router) or `gemini` | `laya` |
| `LAYA_MODEL` | Local router model | `multilingual` |
| `LAYA_SERVE_URL` | Self-hosted `laya-serve` endpoint | `http://127.0.0.1:8000` |
| `EMBEDDING_MODEL` | `bge-small`, `minilm`, `gemini-embedding-001`, or `local` | `bge-small` |

## Database & Vector Store
| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL DSN (blank uses offline SQLite) | *(blank → SQLite)* |
| `QDRANT_URL` | Optional Qdrant server URL | *(blank → SQL BLOB fallback)* |
| `QDRANT_API_KEY` | Qdrant API key (if auth enabled) | *(blank)* |
| `QDRANT_COLLECTION` | Collection prefix for vector isolation | `axiom_grievances` |
| `AUTO_SEED_ON_START` | Auto-seed CSVs on startup (`false` preserves wipes) | `true` (`false` in demo) |

## Auth, RBAC & 2FA
| Variable | Purpose | Default |
|---|---|---|
| `OFFICER_API_TOKEN` | Legacy single officer token fallback | *(auto-generated if blank)* |
| `OFFICER_TOKENS` | Comma-separated `officer:token` pairs | *(blank)* |
| `BOOTSTRAP_ADMIN_USER` | Initial admin username | *(blank)* |
| `BOOTSTRAP_ADMIN_PASSWORD` | Initial admin password | *(blank)* |
| `BOOTSTRAP_ADMIN_NAME` | Initial admin display name | *(blank)* |
| `REQUIRE_TOTP` | Enforce RFC 6238 TOTP 2FA on password login | `true` |

## Extensions (E01–E07)
Set each to `true` to enable in `/console`:
- `ENABLE_EXT_01_LIVE_POLICY=true`
- `ENABLE_EXT_02_PROMPT_INJECTION=true`
- `ENABLE_EXT_03_DEPT_DEPENDENCIES=true`
- `ENABLE_EXT_04_FIELD_VERIFICATION=true`
- `ENABLE_EXT_05_OFFLINE_RESILIENCE=true`
- `ENABLE_EXT_06_RECURRING_HOTSPOTS=true`
- `ENABLE_EXT_07_ESCALATION_LADDER=true`

## Observability (Langfuse v5)
| Variable | Purpose | Default |
|---|---|---|
| `LANGFUSE_PUBLIC_KEY` | Langfuse public key | *(blank)* |
| `LANGFUSE_SECRET_KEY` | Langfuse secret key | *(blank)* |
| `LANGFUSE_HOST` | Langfuse server URL | `https://cloud.langfuse.com` |
| `LANGFUSE_PUBLIC_TRACES` | Enable sanitized public trace links | `false` |

## Policy Gate & SLA Thresholds
```env
CONFIDENCE_THRESHOLD=0.80
TOP2_SENSITIVE_FLOOR=0.15
RAG_SIM_FLOOR=0.80
GROUNDING_FLOOR=0.75
DUP_SIM_CUTOFF=0.80
DUP_CROSS_AREA_CUTOFF=0.90
ENABLE_DUP_TIME_WINDOW=true
DUP_WINDOW_DAYS=7
PII_PROB_FLOOR=0.55
MISSING_INFO_THRESHOLD=0.55
SLA_OPEN_LOAD_FLOOR=2.0
```
