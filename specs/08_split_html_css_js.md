
# Feature 8: Split single-file app into HTML, CSS, and JS files

## Goal

Move the existing inline CSS and JavaScript out of the single HTML file without changing app behavior.

## Required output structure

Create:

- `index.html`
- `css/styles.css`
- `js/app.js`

## Rules

- Do not refactor application logic.
- Do not rename functions.
- Do not change UI behavior.
- Do not split JavaScript into multiple files yet.
- Do not introduce npm, bundlers, frameworks, modules, TypeScript, or build tooling.
- Preserve Tailwind CDN usage.
- Preserve Google Fonts usage.
- Preserve IndexedDB behavior.
- Preserve all current screens, event listeners, exports, provider settings, and stage workflow.

## Acceptance criteria

- `index.html` loads the app.
- CSS styles are preserved.
- JavaScript runs without syntax errors.
- Existing project workflow still works.
- Browser console has no new errors caused by the split.

