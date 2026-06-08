
# Crucible — Discovery Pipeline User Manual

## Overview

Crucible is a single-user consulting discovery workbench. It transforms raw client input, call notes, and messy briefs into structured engineering blueprints through a 10-stage AI-powered pipeline.

- **Node.js/Express server** with SQLite backend (`better-sqlite3`)
- **REST API** — all data persisted in a local SQLite database (`data/crucible.db`)
- **Supports local and remote LLMs** — use OpenAI, LM Studio, Ollama, or any OpenAI-compatible API
- **Frontend** — single-page app with Tailwind CSS, served by the Express server

---

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the server:
   ```bash
   npm start
   ```
   This launches the app at `http://localhost:3000`.
3. Open a Chromium-based browser (Chrome, Edge, Brave) and navigate to the URL.
4. Go to **Settings** and configure at least one LLM provider.
5. Create a project and start running stages.

> **Note:** The server must be running for the app to work. All data is stored in `data/crucible.db`.

---

## Screens

| Screen | Purpose |
|---|---|
| **Projects** | List, create, delete, and import projects |
| **Setup** | Enter the raw client brief, call notes, and project metadata |
| **Pipeline** | Run each stage, view/edit outputs, approve or flag stale results |
| **Deliverables** | Export Markdown briefs, engineering docs, or raw JSON bundles |
| **Settings** | Configure LLM providers, API keys, routing, and defaults |

Navigation buttons appear in the top header once a project is open.

---

## Projects Screen

- **New Project** — Creates an empty project and takes you to Setup.
- **Import JSON** — Imports a previously exported `.json` bundle. If the project ID already exists, you're prompted to import as a copy.
- Click a project card to open it in the Pipeline view.
- Hover a card and click the trash icon to delete (with confirmation).

---

## Setup Screen

Fill in these fields before running any pipeline stages:

| Field | Description |
|---|---|
| **Project Title** | A short name for the project (e.g. "Solar System Poster Generator") |
| **Client Name** | Who the project is for |
| **Raw Client Message** | Paste the client's brief, email, or notes exactly as received |
| **Live Discovery Notes** | Messy notes captured while speaking with the client |
| **Phone/Call Notes** | Notes from follow-up calls or recorded conversations |

- **Save** — Persists changes to SQLite.
- **Save & Go to Pipeline** — Saves and navigates to the Pipeline screen.

All fields are optional except at least one of Raw Message or Live Notes (required to run Stage 1).

---

## Pipeline Screen

The Pipeline screen is split into two panels:

### Left sidebar — Stage list
Each stage shows its status:

| Status | Color | Meaning |
|---|---|---|
| Empty | Gray | Never run |
| Draft | Amber | Output generated, not yet approved |
| Approved | Green | Output confirmed and locked |
| Stale | Red | Upstream data changed since last run; re-run required |

### Right panel — Stage details

For the selected stage, you see:

1. **Status badge** and stage description/role
2. **Inputs** — collapsible section showing all inputs that feed this stage
3. **Actions** — Run, Rerun, Approve, View JSON, Copy, Edit
4. **Output** — formatted display of the stage results
5. **Consultant Summary** — internal (candid) and client-safe (diplomatic) summaries
6. **Questions to Ask Next** — actionable follow-up questions for the client
7. **Stage Notes** — free-text notes, saved on blur

### Running a Stage

Click **Run Stage**. The app:
1. Collects all required inputs for the stage
2. Sends them to the configured LLM provider
3. Parses the JSON response
4. Validates the output against the expected schema
5. If invalid, retries with schema in prompt (same provider)
6. If still invalid and structurer is configured, uses a separate structurer LLM to fix malformed JSON
7. Saves the output with metadata (model, latency, prompt version)

If the output is invalid JSON after all attempts, the stage is marked `failed` and the raw text is saved for inspection.

### Approving a Stage

Click **Approve** to lock the output. This:
- Marks the stage as `approved`
- Records time-to-accept
- Any subsequent downstream stages are automatically flagged as `stale` if you modify this stage later

Click **Approve** again to toggle approval off (set back to `draft`).

### Editing Output

Click **Edit JSON** to open the output in a text editor. After saving:
- The edit is recorded in the stage's `human_edits` history
- All downstream stages are marked `stale`

---

## The 10 Stages

| # | Name | Role | Key Inputs |
|---|---|---|---|
| 1 | Signal Extraction | Senior Product Strategist | Raw client message, live notes |
| 2 | Intent Synthesis | AI Product Architect | Raw message, stage 1 signals, live notes, phone notes |
| 3 | MVP Module Definition | Systems Architect | Stage 2 intent |
| 4 | Scope & Assumptions Gate | Discovery Scope Reviewer | Raw message, live notes, phone notes, stage 1 signals, stage 2 intent, stage 3 modules |
| 5 | Technology Stack | Solutions Architect | Stage 4 scope, stage 3 modules, stage 2 intent |
| 6 | Data Model | Data Architect | Stage 5 tech stack, stage 4 scope, stage 3 modules |
| 7 | Screens, APIs & Permissions | Product Engineer | Stage 6 data model, stage 5 tech stack, stage 4 scope, stage 3 modules |
| 8 | Risk Register | Technical Risk Auditor | Stage 7 screens, stage 6 data model, stage 5 tech stack, stage 4 scope |
| 9 | Execution Plan | Engineering Program Manager | Stage 8 risks, stage 7 screens, stage 6 data model, stage 3 modules |
| 10 | Implementation Backlog & Test Plan | Implementation Planner | Stage 9 execution, stage 8 risks, stage 7 screens, stage 6 data model, stage 5 tech stack, stage 4 scope, stage 3 modules |

Each stage's output feeds downstream stages. Changing an upstream stage cascades staleness forward.

---

## Deliverables Screen

Four export options:

### 1. Discovery Primer (Client-Facing)
A readable, diplomatic Markdown document. Options:
- Include Executive Summary (from stage 2)
- Include All Stages (formatted for clients, no raw JSON)
- Include Stage Notes

### 2. Engineering Plan
A technical Markdown document with raw JSON blocks. Options:
- Include JSON blocks
- Include metadata (model, latency, prompt version)

### 3. Discovery Brief
A short client-ready follow-up document containing:
- Project intention, core problem, target user
- Key assumptions and constraints
- MVP module direction
- Primary risks
- Open questions and suggested next steps

### 4. JSON Bundle
The full project data as a `.json` file — can be re-imported later.

All exports include a **Preview** button (opens a document preview modal) and a **Download** button. A **Regenerate Exports** button refreshes the cached export content.

---

## Settings Screen

### LLM Providers

Each provider has:
- **Base URL** — the API endpoint (e.g. `https://api.openai.com/v1`)
- **API Key** — stored in SQLite only, never leaves your machine
- **Model** — the model identifier (e.g. `gpt-4.1-mini`)

Default providers pre-configured:
| Provider | Base URL | Use Case |
|---|---|---|
| OpenAI (Remote) | `https://api.openai.com/v1` | Remote, high-quality |
| LM Studio (Local) | `http://127.0.0.1:1234/v1` | Local models |
| Osmosis Structurer | `http://127.0.0.1:1234/v1` | JSON cleanup via local model |

### Routing

Control which provider handles which stages:
- **Stages 1–2** — Signal extraction and intent synthesis
- **Stages 3–8** — Architecture, risk, and planning
- **Structurer** — Optional second-pass LLM that fixes malformed JSON (disabled by default)

### API Keys

API keys are stored in SQLite (`data/crucible.db`). They are never sent to any server except the configured provider's base URL.

---

## Keyboard and Interaction Notes

- **Stage notes** are auto-saved when you click away from the text area (blur event).
- **Copy buttons** appear on summaries and questions — click to copy to clipboard.
- **Collapsible inputs** — click the "Inputs" header to expand/collapse.
- **All project data** persists in SQLite until you delete it.
- **Document preview** — click Preview to open a rendered Markdown preview modal. Press Escape or click the backdrop to close.

---

## Utility Scripts

### Bulk CSV Runner (`scripts/bulk-run.js`)
Puppeteer-based script that imports projects from a CSV file and runs them through the pipeline in a browser.

```bash
node scripts/bulk-run.js <file.csv> [--stages=1-3] [--dry-run]
```

Options:
- `--stages=1-3` — Run stages 1 through 3 (default)
- `--stages=1-8` — Run all 8 stages
- `--dry-run` — Show CSV parsing without running

Requires: LM Studio running locally at `http://127.0.0.1:1234/v1`.

### CSV Importer (`scripts/import-csv.js`)
Imports projects directly into the SQLite database from a CSV file.

```bash
node scripts/import-csv.js <file.csv> [--dry-run]
```

CSV column mapping:
| Column | Maps to |
|---|---|
| `title`, `name`, `project` | `title` |
| `client`, `client_name`, `customer` | `client_name` |
| `description`, `brief`, `message`, `raw_message` | `raw_message` |
| `notes`, `live_notes` | `live_notes` |
| `phone_notes`, `phone` | `phone_notes` |

Extra columns are appended to `live_notes`.

---

## Tests

### E2E Test Suite (`tests/e2e.test.js`)
Interactive Puppeteer-based end-to-end test suite with a visual browser panel.

```bash
npm test
```

Requires: LM Studio running with a model loaded (default: `gemma-4-12b-it` at `http://127.0.0.1:1234/v1`).

Tests include:
- App loads
- Create project
- Open pipeline
- Run and approve each of the 8 stages
- Export Markdown, Discovery Brief, JSON Bundle, and DB Dump

The test runner is interactive — press Enter in the terminal to advance each test. A visual panel is injected into the browser showing pass/fail status.

---

## Troubleshooting

| Issue | Fix |
|---|---|
| Server won't start | Ensure Node.js is installed. Run `npm install` first |
| LLM call fails with CORS | Use a local provider or ensure your proxy allows CORS |
| Stage output is `failed` | The LLM returned non-JSON. Click Edit JSON to inspect the raw output |
| Stage shows `stale` | An upstream stage was modified. Re-run the stage to refresh |
| Settings don't persist | Settings are in SQLite — check `data/crucible.db` exists |
| Export buttons do nothing | Ensure you have a project open (not on the Projects screen) |
| JSON import fails | The file must be a valid Crucible JSON bundle (exported from this app) |
| Bulk runner fails | Ensure LM Studio is running and the CSV is properly formatted |

---

## Data Model

Each project stores:
- `project_id` — unique identifier
- `title`, `client_name`, `raw_message`, `live_notes`, `phone_notes`
- `stage_outputs` — map of 10 stages, each with:
  - `status` — empty / draft / approved / stale / failed
  - `current` — latest output with metadata
  - `history` — array of previous outputs
  - `human_edits` — edit audit trail
  - `stage_notes` — consultant notes
  - `time_to_accept_seconds` — time to approve
- `exports` — cached export content (primer, brief, engineering)
- `notes` — general project notes
- `metadata` — created_at, updated_at, version

---

## File Structure

```
Crucible_0.1/
├── index.html              Entry point (loads Tailwind, Mermaid, api.js, app.js)
├── crucible.html           Minimal entry (no Mermaid, no api.js)
├── crucible_combined.html  Build output (all files concatenated)
├── server.js               Express server with SQLite backend
├── package.json            Dependencies and scripts
├── js/
│   ├── api.js              REST API client (fetch-based)
│   └── app.js              All application logic, prompts, rendering
├── css/
│   └── styles.css          Styles (scrollbar, badges, toasts, preview modal)
├── data/
│   └── crucible.db         SQLite database
├── scripts/
│   ├── bulk-run.js         Puppeteer bulk CSV runner
│   ├── import-csv.js       CSV importer (writes to SQLite)
│   └── sample-projects.csv Sample CSV data
├── tests/
│   ├── e2e.test.js         Interactive E2E test suite
│   ├── server.js           Test server
│   └── output/             Test output directory
├── specs/                  Feature specifications (9 spec files)
├── build.sh                Shell concatenation script
├── build.js                Node.js build script
└── crucible-summary.md     Project summary with Mermaid diagram
```

---

## Build Scripts

Crucible includes two build scripts for combining files:

### build.sh (Shell)
Runs in bash environments. Concatenates CSS, HTML, and JS files into `crucible_combined.html`.

```bash
bash build.sh
```

### build.js (Node.js)
A comprehensive Node.js script that collects and concatenates all .js, .json, .css, .html, and .csv files from the project directory (excluding node_modules and hidden directories).

```bash
node build.js
```

Output is written to `crucible_combined.html` in the project root.

---

## Security Notes

- All data stays in your local SQLite database (`data/crucible.db`).
- API keys are stored in SQLite, sent only to the configured provider endpoint.
- The app uses `escapeHtml` on all user-provided text rendered via `innerHTML` to prevent XSS.
- The structurer provider is configurable via Settings — enable it by selecting a provider in the Structurer routing dropdown.


