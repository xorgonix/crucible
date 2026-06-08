
# Crucible_0.1
**Category:** Prompting App

### What It Does
Crucible is a browser-based consulting discovery workbench designed to transform raw client input, call notes, and messy briefs into structured engineering blueprints through an AI-powered pipeline. The application operates as a single-user tool with no server requirements, storing all data locally in the browser's IndexedDB.

Key features include:
- 6-stage AI pipeline for processing client information
- Multi-provider LLM support (OpenAI, LM Studio, Ollama)
- Real-time status tracking with visual indicators
- Client-facing and internal consultant summaries
- JSON import/export functionality
- Local data persistence with no cloud dependencies

### How It Works
The application uses a 6-stage pipeline architecture where each stage processes inputs from previous stages using LLM providers. The workflow begins with raw client input and progressively refines it through structured analysis stages.

**Technical Implementation:**
- **Frontend:** Single-page application with Tailwind CSS styling
- **Backend:** Node.js/Express server with SQLite database (better-sqlite3)
- **Data Storage:** Hybrid approach using IndexedDB for browser storage and SQLite for server-side persistence
- **LLM Integration:** Supports multiple OpenAI-compatible API providers
- **Pipeline Logic:** Sequential processing with dependency tracking and staleness detection
- **UI Components:** React-like component structure with stage-based navigation

The system implements a sophisticated pipeline where each stage has defined inputs, outputs, and processing roles. Stage outputs are validated and can be edited, with changes automatically propagating staleness to dependent downstream stages.

### Architecture (Mermaid)
```mermaid
graph TD
    A[Client Input] --> B[Stage 1: Signal Extraction]
    B --> C[Stage 2: Intent Synthesis]
    C --> D[Stage 3: MVP Module Definition]
    D --> E[Stage 4: Technology Stack]
    E --> F[Stage 5: Data Model]
    F --> G[Stage 6: Screens & APIs]
    G --> H[Stage 7: Risk Register]
    H --> I[Stage 8: Execution Plan]
    
    B --> J[LLM Provider 1]
    C --> J
    D --> J
    E --> J
    F --> J
    G --> J
    H --> J
    I --> J
    
    J --> K[Structured Output]
    K --> L[Consultant Review]
    L --> M[Client Delivery]
    
    subgraph "Data Layer"
        N[IndexedDB] --> O[Project Data]
        P[SQLite] --> Q[Server Cache]
    end
    
    subgraph "Provider Options"
        R[OpenAI Remote]
        S[LM Studio Local]
        T[Ollama Local]
    end
```

### Key Components
1. **Project Management:** Create, import, export, and delete projects
2. **Pipeline Interface:** Stage-by-stage processing with visual status indicators
3. **LLM Provider Management:** Configure multiple providers with routing rules
4. **Export System:** Generate client-facing and technical documentation
5. **Settings Persistence:** Save provider configurations and preferences

### Data Flow
- Raw client input enters the system
- Each stage processes inputs using configured LLM providers
- Outputs are validated, stored, and displayed with metadata
- Changes trigger staleness flags for dependent stages
- Final outputs can be exported as Markdown or JSON bundles

### Security Considerations
- All data remains local (browser/SQLite storage)
- API keys stored in IndexedDB only
- XSS protection via HTML escaping
- No external data transmission except to configured LLM providers


