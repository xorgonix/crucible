
# Codex Specification: Improve Crucible Personal Discovery Pipeline

## Project context

Crucible is a **single-user, browser-based consulting discovery workbench**. It is used by one consultant while talking to a client. The goal is to turn messy client input and call notes into structured discovery outputs:

1. Signal Extraction
2. Intent Synthesis
3. MVP Module Definition
4. Architecture Draft
5. Risk Register
6. Execution Plan

The app is currently a single-file HTML/JS prototype using:

- Tailwind CDN
- IndexedDB
- OpenAI-compatible `/chat/completions` calls
- local/remote provider settings
- stage-by-stage JSON outputs
- manual editing and approval
- Markdown/JSON export

Preserve the current working architecture unless explicitly instructed otherwise.

---

# Prime directive

**Do not rewrite the whole application.**

Make small, surgical changes. Preserve:

- existing stage workflow
- existing IndexedDB project format where possible
- existing UI style
- existing provider settings
- existing stage approval/stale cascade behavior
- existing export behavior
- single-file HTML/JS structure for now

Do not convert to React, Vue, Astro, Svelte, TypeScript, build tooling, npm, backend services, or modules.

This must remain a simple personal tool.
# Important caution

The current app is already functional enough to preserve. Do not “modernize” it. Do not improve architecture unless the current feature requires it. This is a personal field tool, not a production SaaS application.

