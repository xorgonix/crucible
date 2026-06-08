

# Feature 3: Add “Internal vs Client-Safe” language

## Goal

Crucible should be honest internally but diplomatic externally.

The app needs to distinguish blunt consultant notes from client-facing language.

## Schema changes

Add to Stage 1 and Stage 2 output schemas:

```
internal_summary: '',client_safe_summary: ''
```

## Prompt behavior

For Stage 1 and Stage 2, instruct the model:

```
internal_summary should be candid and useful to the consultant.client_safe_summary should say the same thing diplomatically in language suitable to show the client.
```

Example:

```
{  "internal_summary": "The client appears to want a polished app but has not clarified the workflow, users, budget, or data ownership assumptions.",  "client_safe_summary": "The project would benefit from clarifying workflow, users, budget expectations, and data ownership before technical design begins."}
```

## UI changes

If either field exists, show a panel before the JSON editor:

```
Consultant Summary
```

Render:

- Internal Summary
- Client-Safe Summary

Add buttons:

- `Copy Internal`
- `Copy Client-Safe`

---


# Feature 4: Add “One-Click Discovery Brief” export

## Goal

Add a quick export specifically for the consultant to send or paste after a call.

Current export is useful, but a shorter brief would be more practical.

## Add new export button

On Deliverables screen, add a third Markdown export card:

```
Discovery Brief
```

Description:

```
Short client-ready brief with intention, assumptions, risks, next questions, and proposed MVP direction.
```

Button:

```
Export Discovery Brief
```

## Output format

Create function:

```
generateDiscoveryBrief(project)
```

Markdown structure:

```
# Discovery Brief: [Project Title]**Client:** [Client Name]  **Date:** [Date]## Project Intention[from Stage 2 product_intention]## Core Problem[from Stage 2 core_problem_statement]## Target User[from Stage 2 target_user]## Current Understanding[from Stage 2 client_safe_summary if available, otherwise generated from Stage 2]## Key Assumptions[from Stage 1 business_model_assumptions + Stage 2 constraints]## MVP Direction[from Stage 3 modules, in-scope only]## Primary Risks[from Stage 5 risks, top 3-5]## Questions to Resolve[from Stage 1 and Stage 2 questions_to_ask_next, deduplicated]## Suggested Next StepA short paragraph recommending a follow-up call, scope confirmation, or prototype definition.
```

Do not include raw JSON in this export.

---


