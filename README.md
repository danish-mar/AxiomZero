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
│   ├── Project_Overview.pdf
│   └── Architecture_Diagram.png
├── 03_Demo/
│   └── Screenshots/              # Web, Vaani, Mobile App, Console & E01–E07 screenshots
├── 04_Test_Cases/
│   ├── Test_Cases.pdf
│   └── Sample_Test_Data/         # City/college CSVs, V2–V4 policy updates, invalid packs & voice samples
└── 06_Setup_Instructions/
    ├── Installation_Guide.md
    ├── Requirements.txt
    └── Environment_Configuration.md
```

## Quick Links
- [Documentation Index](02_Documentation/README.md)
- [Project Overview (PDF)](02_Documentation/Project_Overview.pdf)
- [Demo Screenshots](03_Demo/Screenshots/README.md)
- [Test Cases (PDF)](04_Test_Cases/Test_Cases.pdf)
- [Sample Test Data](04_Test_Cases/Sample_Test_Data/README.md)
- [Installation Guide](06_Setup_Instructions/Installation_Guide.md)
- [Requirements](06_Setup_Instructions/Requirements.txt)
- [Environment Configuration](06_Setup_Instructions/Environment_Configuration.md)

## Security Note
Never commit `.env`, API keys, access tokens, SQLite database files (`*.db`), or user-uploaded media (`video_uploads/`, `evidence_uploads/`). They are excluded via [`.gitignore`](.gitignore).
