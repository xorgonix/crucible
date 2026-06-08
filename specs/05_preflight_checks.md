
# Feature 7: Preserve exports, but respect checkboxes

The Deliverables screen currently has checkboxes for including executive summary, stages, notes, JSON metadata, etc. Make those checkboxes actually affect output.

Current behavior can stay as fallback, but the buttons should read the checkbox states.

For client export:

- `export-client-exec`
- `export-client-stages`
- `export-client-notes`

For engineering export:

- `export-eng-json`
- `export-eng-metadata`

If a checkbox does nothing, either wire it up or remove it.

---


