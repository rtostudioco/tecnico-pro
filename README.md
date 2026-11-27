# Técnico Pro

**A local-first IT operations and technical support workspace by RTO Studio.**

Técnico Pro is a web application for organizing technical support work: assets, service requests, incidents, maintenance, knowledge articles and operational reporting. Its AI assistant is powered through a Dify integration.

## Project status

Early foundation — architecture and MVP scaffolding.

## Architecture

- **Frontend:** React + TypeScript + Vite
- **Backend:** Python 3.11+ / FastAPI
- **Database:** SQLite for the local MVP; PostgreSQL is a future deployment option
- **AI orchestration:** Dify API (configured separately)
- **Deployment:** local-first; no cloud dependency required for core workflows

The application does not embed or reimplement Dify. The backend acts as a secure adapter so Dify credentials never reach the browser.

## Hardware-aware development

The initial development target is a Windows laptop with 8 GB RAM and integrated graphics. Keep the stack lightweight:

- Run the frontend and API directly on the host.
- Use SQLite initially; avoid requiring Docker for normal development.
- Treat Dify as an external service. A separate Dify self-hosted deployment may be resource-intensive on an 8 GB machine.
- Do not require local GPU inference.

## Repository layout

```
backend/
  app/
    main.py
    config.py
  pyproject.toml
frontend/
  src/
    App.tsx
    main.tsx
  index.html
  package.json
docs/
  ARCHITECTURE.md
.env.example
.gitignore
```

## Quick start

Requirements: Python 3.11+ and Node.js 20+.

### Backend

```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e .
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API health check: http://127.0.0.1:8000/health  
API docs: http://127.0.0.1:8000/docs

### Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Vite will print the local development URL.

## Configuration

Copy `.env.example` to `backend/.env` when configuring the backend. Set Dify credentials only in the backend environment. Never commit API keys, tokens, passwords, or real customer data.

## Product principles

1. Local-first core workflows.
2. Human approval for consequential actions.
3. AI suggestions are explainable and never silently execute changes.
4. Auditability and data minimization.
5. Spanish-first interface, with internationalization planned.

## License

To be decided before public distribution.
