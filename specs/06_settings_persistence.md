
# Feature 8: Improve settings persistence display

## Current problem

Routing settings can be saved, but when returning to Settings screen, selected values may not reflect stored settings.

## Required behavior

When rendering Settings:

1. Load `routing` from IndexedDB.
2. Set selects to saved values.
3. If missing, use defaults:
    - `route12: remote_openai`
    - `route36: remote_openai`
    - `structurer: structurer_local`

---


