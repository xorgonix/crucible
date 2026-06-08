
# Feature 5: Add import JSON bundle

## Goal

The app already exports a complete JSON bundle. Add the ability to import one.

## UI changes

On Projects screen, near “New Project”, add:

```
Import JSON
```

Clicking it opens a file picker for `.json`.

## Behavior

When selected:

1. Parse file as JSON.
2. Validate that it has at least:
    - `project_id`
    - `metadata`
    - `stage_outputs`
3. If valid, save to IndexedDB.
4. If a project with same `project_id` exists, ask:
    
    ```
    A project with this ID already exists. Import as a copy?
    ```
    
5. If importing as copy:
    - generate new `project_id`
    - append `" (Imported Copy)"` to title
    - set `metadata.created_at` and `metadata.updated_at` to now
6. Show toast success/failure.

---


