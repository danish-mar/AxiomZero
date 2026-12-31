# Installation Guide

Follow these steps to run **AXIOM ZERO** locally for testing or demo playback.

## Prerequisites
- **Python 3.12+** (recommended via [`uv`](https://docs.astral.sh/uv/))
- **Optional:** PostgreSQL 17+ (`DATABASE_URL`) and Qdrant (`QDRANT_URL`) — defaults cleanly to offline SQLite if omitted.
- **Optional:** Node.js 20+ (only needed for the companion mobile app under `01_Source_Code/Frontend/Application/`).

## 1. Install Website & API Dependencies
From `01_Source_Code/Website/`:

```bash
cd 01_Source_Code/Website
uv sync
# Optional PostgreSQL driver:
uv sync --extra postgres
# Or with pip:
python -m venv .venv
source .venv/bin/activate
pip install -r ../../06_Setup_Instructions/Requirements.txt
```

## 2. Create Your `.env` File (Required — Not Shipped in Repo)
No real `.env` file is included in this repository for security reasons. Copy the template and add your own keys:

```bash
cp .env.example .env
```

Minimum recommended `.env` inside `01_Source_Code/Website/.env`:

```env
# Gemini API key (same key works for intake LLM, decisions, STT, and Vaani /call)
GEMINI_API_KEY=your-gemini-api-key
XKIRO_API_KEY=your-gemini-api-key
XKIRO_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
XKIRO_MODEL=gemini-3.1-flash-lite

# Simplest setup (no GPU required)
DECISION_BACKEND=gemini
EMBEDDING_MODEL=local

# First Officer Console Admin account (choose a password with 8+ characters)
BOOTSTRAP_ADMIN_USER=admin
BOOTSTRAP_ADMIN_PASSWORD=choose-a-strong-password
REQUIRE_TOTP=false

# Enable all seven extensions (E01–E07)
ENABLE_EXT_01_LIVE_POLICY=true
ENABLE_EXT_02_PROMPT_INJECTION=true
ENABLE_EXT_03_DEPT_DEPENDENCIES=true
ENABLE_EXT_04_FIELD_VERIFICATION=true
ENABLE_EXT_05_OFFLINE_RESILIENCE=true
ENABLE_EXT_06_RECURRING_HOTSPOTS=true
ENABLE_EXT_07_ESCALATION_LADDER=true
```

See [`Environment_Configuration.md`](Environment_Configuration.md) for every variable (including optional PostgreSQL, Qdrant, Langfuse, and Android app `.env` setup).

## 3. Start the Web & API Server
```bash
# Optional: enable all E01–E07 extensions
export ENABLE_EXT_01_LIVE_POLICY=true
export ENABLE_EXT_02_PROMPT_INJECTION=true
export ENABLE_EXT_03_DEPT_DEPENDENCIES=true
export ENABLE_EXT_04_FIELD_VERIFICATION=true
export ENABLE_EXT_05_OFFLINE_RESILIENCE=true
export ENABLE_EXT_06_RECURRING_HOTSPOTS=true
export ENABLE_EXT_07_ESCALATION_LADDER=true

uv run --no-sync python -c "from demo_zero.web import create_app; create_app().run(host='0.0.0.0', port=5050, debug=False)"
```

## 4. Seed Data (Explicit)
If `AUTO_SEED_ON_START=false` (recommended after a full wipe), seed CSV data and build embeddings either from:
- **Console UI:** `Admin Settings → Seed database & embeddings`
- **CLI:** `uv run --no-sync python -m demo_zero.cli --reseed`

## 5. Run Test Suite
```bash
DATABASE_URL="" QDRANT_URL="" uv run --no-sync pytest -v
```

## Endpoints
- Citizen Portal: `http://127.0.0.1:5050/`
- Vaani Live Voice Call: `http://127.0.0.1:5050/call`
- Officer Operations Console: `http://127.0.0.1:5050/console`
