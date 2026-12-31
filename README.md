# AXIOM ZERO

Hackathon submission package for **AXIOM ZERO** — a policy-gated, multilingual, agentic public grievance redressal platform with real-time voice intake (**Vaani**), fail-closed safety routing, hybrid RAG memory, and role-based operations console.

## Repository Structure

```text
AxiomZero/
├── 01_Source_Code/
│   ├── Frontend/
│   │   ├── Website/          # Citizen portal, Vaani live voice call (/call), and Officer Operations Console (/console)
│   │   └── Application/      # Companion mobile application (Android / Expo)
│   ├── Backend/              # Flask API, pure-Python policy gate, extensions (E01–E07), Vaani WebSocket bridge, RBAC auth
│   ├── Database/             # Schema definitions, migrations, CSV seed packs, Qdrant/SQL vector helpers
│   └── Other_Files/          # Scripts, tests, CI workflows, Docker & lockfiles
├── 02_Documentation/
│   ├── README.md
│   ├── Project_Overview.pdf          # (Add final PDF here)
│   └── Architecture_Diagram.png      # (Add final diagram here)
└── 06_Setup_Instructions/
    ├── Installation_Guide.md
    ├── Requirements.txt
    └── Environment_Configuration.md
```

## Quick Links
- [Documentation Index](02_Documentation/README.md)
- [Installation Guide](06_Setup_Instructions/Installation_Guide.md)
- [Requirements](06_Setup_Instructions/Requirements.txt)
- [Environment Configuration](06_Setup_Instructions/Environment_Configuration.md)

## Security Note
Never commit `.env`, API keys, access tokens, SQLite database files (`*.db`), or user-uploaded media (`video_uploads/`, `evidence_uploads/`). They are excluded via [`.gitignore`](.gitignore).
