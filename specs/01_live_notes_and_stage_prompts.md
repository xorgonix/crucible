
# Feature 1: Add “Live Discovery Notes”

## Goal

Add a new field for messy notes taken during a client conversation.

This is different from `phone_notes`. It is intended for live, rough, partial observations while talking.

## Data model

Add this field to project objects:

```
live_notes: ''
```

Update `createEmptyProject()` so new projects include:

```
live_notes: ''
```

When loading older projects that do not have `live_notes`, treat it as an empty string.

## UI changes

On the Project Setup screen, add a textarea between **Raw Client Message** and **Phone / Call Notes**:

Label:

```
Live Discovery Notes
```

Help text:

```
Messy notes captured while speaking with the client
```

Placeholder:

```
Budget concern mentioned. Client may not understand API costs. Asked about ownership/export. Main pain seems to be workflow, not UI.
```

When saving setup or going to pipeline, save:

```
currentProject.live_notes = $('#setup-live-notes').value;
```

## Pipeline input changes

Update stage input handling so stages can include `live_notes`.

Recommended input keys:

- Stage 1: `raw_message`, `live_notes`
- Stage 2: `raw_message`, `stage_1_signal`, `live_notes`, `phone_notes`

Update the input display panel to render `live_notes` as **Live Discovery Notes**.



# Feature 2: Add “Questions to Ask Next”

## Goal

Crucible should help during the client call, not only afterward.

Add `questions_to_ask_next` to early-stage outputs.

## Schema changes

Stage 1 output schema should add:

```
questions_to_ask_next: []
```

Stage 2 output schema should also add:

```
questions_to_ask_next: []
```

## Prompt changes

Update Stage 1 prompt to request:

```
questions_to_ask_next — array of specific questions the consultant should ask next to clarify the client’s need
```

Update Stage 2 prompt to request:

```
questions_to_ask_next — array of practical follow-up questions needed before scope, estimate, or architecture can be trusted
```

Questions should be short, direct, and suitable to ask a real client.

Example:

```
"questions_to_ask_next": [  "Who will use this system day to day?",  "What currently happens when this task is done manually?",  "What would make the first version worth paying for?",  "What data must the system store or remember?",  "What is explicitly out of scope for version one?"]
```

## UI changes

When current stage output contains `questions_to_ask_next`, show a small panel above the raw JSON editor:

Title:

```
Questions to Ask Next
```

Render each question as a bullet/list item.

Add a small button:

```
Copy Questions
```

Clicking it copies the questions to clipboard as plain text.

---


