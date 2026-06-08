
# Feature 6: Safer runtime checks

## Goal

Avoid cryptic failures during client use.

## Add preflight checks

Before running a stage:

1. If Stage 1 and `raw_message` plus `live_notes` are both empty, show:
    
    ```
    Add a raw client message or live notes before running Stage 1.
    ```
    
2. If a stage depends on an upstream stage that has no output, show:
    
    ```
    Stage X needs Stage Y output first.
    ```
    
3. If selected provider has no base URL or model, show:
    
    ```
    Provider is missing base URL or model.
    ```
    
4. If remote OpenAI provider is selected and API key is blank, show:
    
    ```
    OpenAI provider requires an API key.
    ```
    

Do not call the model if preflight fails.

---


