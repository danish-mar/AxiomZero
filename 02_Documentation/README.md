# AXIOM ZERO — Documentation

This folder holds the high-level project documentation for submission.

## Contents
- `README.md` — Documentation index (this file).
- `Project_Overview.pdf` — *Pending upload* (problem statement, architecture highlights, responsible AI design, demo walkthrough).
- `Architecture_Diagram.png` — *Pending upload* (system diagram showing intake, policy gate, RAG memory, extensions E01–E07, and Vaani live voice pipeline).

## Core Highlights
- **Fail-Closed Policy Gate** — Pure-Python safety & routing checks (`HUMAN_REVIEW` vs. `AUTO_RESOLVED` with honest `Pending Citizen Confirmation` status).
- **Vaani Live Voice Assistant (`/call`)** — Real-time multilingual voice intake using Gemini Live API (`gemini-live-1`) over TCP WebSocket with tool calling (`file_grievance`, `check_ticket_status`).
- **Role-Based Operations Console (`/console`)** — 4-tier RBAC (`OFFICER` L0, `SUPERVISOR` L1, `SENIOR_OFFICER` L2, `ADMIN`), optional RFC 6238 TOTP, Admin Settings page, and persistent GitGraph policy/seed version history.
- **Hybrid RAG & Observability** — PostgreSQL/SQLite + optional Qdrant dense vector search with strict active-model isolation, local PII scrubbing, and Langfuse dual masking.
