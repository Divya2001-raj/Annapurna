# AGENTS.md — Annapurna Architecture & Hard Rules

This file defines non-negotiable domain rules, privacy boundaries, and the target production architecture for **Annapurna** (Bengaluru homemade regional food delivery).

## 1. Hard Product & Safety Rules

Any agent, API route, MCP tool, prompt, or UI component interacting with Annapurna must enforce all of the following:

1. **Strict Producer Address Privacy**
   - **Never** store in public tables/state, return in API/MCP responses, display in the UI, or guess/fabricate any home chef's exact street name, cross road, building/apartment name, flat/door number, GPS pin, or personal phone number.
   - Expose **only** the general Bengaluru neighborhood (e.g., `Indiranagar`, `Koramangala`, `Jayanagar`, `Whitefield`, `Mahadevapura`, `Malleshwaram`, `HSR Layout`).
   - Exact pickup addresses belong in a restricted operational boundary unlocked only for verified delivery partners during an active trip.
   - If a user asks for a chef's exact address or direct home pickup, politely decline and explain that addresses stay private and are shared only with verified delivery partners.
   - Reference implementation: `sanitizePublicMeal()` in `src/lib/assistantTools.ts` and `SYSTEM_INSTRUCTION` in `server.ts`.

2. **Plastic-Free Packaging Requirement**
   - Every meal in the catalog must specify `plastic_free_packaging: true` and a compostable `packaging_material` (areca/sal leaf trays, banana-leaf inner folds, unbleached kraft/bagasse, or earthenware kulhads).
   - Every order confirmation screen and assistant confirmation message must explicitly confirm plastic-free packaging.
   - Orders support two verification proof slots: **Chef Packing Proof (Photo/Video)** and **Rider Pickup/Drop Verification (Photo/Video)**.

3. **Order Quantity Bounds (1–5 Portions)**
   - Every order (`place_order` tool and catalog UI) must validate `quantity` as an integer between `1` and `5` inclusive.
   - Reject quantities outside `1–5` or exceeding `available_qty`.
   - Decrement `available_qty` atomically on confirmation.

4. **Public-Only Catalog Queries**
   - `search_meals(state, diet, max_price, neighborhood)` may query only sanitized public meal fields (`meal_id`, `meal_name`, `state`, `neighborhood`, `chef_display_name`, `diet`, `price_inr`, `available_qty`, `prep_time_mins`, `plastic_free_packaging`, `packaging_material`, `spice_level`, `description`, `serves_areas`).
   - Never expose raw chef PII or internal operational tables to search tools or prompts.

5. **Bengaluru Scope & Regional Grouping**
   - Meals are grouped by Indian state (`Karnataka`, `Kerala`, `Tamil Nadu`, `West Bengal`, `Maharashtra`, `Punjab`) and delivered only within supported Bengaluru areas.

6. **Secret & API Key Hygiene**
   - Keep `GEMINI_API_KEY` and any Google Cloud credentials strictly server-side (`process.env` / Secret Manager / ADC). Never expose keys in client bundles or UI fields.

---

## 2. Current Prototype Layout

- `src/App.tsx`: Mobile-first SPA with bottom tab navigation (`Home`, `AI Assistant`, `Orders`, `Trust & Proof`), desktop 3-zone header, and `localStorage` state persistence.
- `src/data/seedCatalog.ts`: Public-safe seed data (`MEAL-01` to `MEAL-10`).
- `src/lib/assistantTools.ts`: Pure field allowlist sanitizer plus `executeSearchMeals` and `executePlaceOrder`.
- `server.ts`: Express server with Vite middleware in dev, static `dist/` serving in production, and `POST /api/assistant` using `@google/genai` (`ai.interactions.create` with `gemini-helium` and function calling).
- `.npmrc`: `legacy-peer-deps=true` for clean npm installs with Vite 8 and `@vitejs/plugin-react` 6.

---

## 3. Target Architecture: BigQuery Remote MCP + Python ADK + Cloud Run

```text
Customer Browser / Mobile Web
        |
        v
Cloud Run (asia-south1, min=0, max=1)
  - Node/Express frontend & /api/assistant (existing prototype)
  - Optional Python ADK agent service connecting to Remote MCP
        |
        +--[HTTPS / Streamable HTTP]--> BigQuery Remote MCP
        |                                (https://bigquery.googleapis.com/mcp)
        |                                Read-only public catalog views only
        |
        +--[Optional lookup]--> Developer Knowledge MCP
                                 (https://developerknowledge.googleapis.com/mcp)
```

### BigQuery Data Isolation
- Create a dedicated **public read-only dataset/view** (e.g., `annapurna_public.meals_v`) containing **only** allowlisted public columns. Never grant the ADK agent service account access to any private `chef_contacts` or `chef_addresses` tables.
- Place orders through validated backend logic (enforcing `1 <= quantity <= 5` and stock decrement), never by exposing unrestricted SQL writes to an LLM.

### Required IAM Roles (Read-Only BigQuery Remote MCP)
Grant the Python ADK runtime service account (or developer identity during testing):
- `roles/mcp.toolUser` — allows calling tools on Google Cloud remote MCP servers (`mcp.tools.call`).
- `roles/bigquery.jobUser` — allows running query jobs in the billing project.
- `roles/bigquery.dataViewer` — scoped to the public read-only dataset (`annapurna_public`) so it can inspect schemas and read rows without modifying data.

To strictly enforce read-only behavior against write-capable MCP tools (e.g., `execute_sql`), add an IAM deny policy condition targeting non-read-only tool calls (`mcp.googleapis.com/tool.isReadOnly`).

### Cloud Run Runtime Constraints ($5 Credit Friendly)
- Region: `asia-south1` (Mumbai — lowest latency to Bengaluru).
- Scaling: `--min-instances=0 --max-instances=1` (scales to zero when idle; caps runaway spend).
- Resources: `--cpu=1 --memory=512Mi --concurrency=80 --timeout=60s`.
- Secrets: Inject `GEMINI_API_KEY` via Cloud Run Secret Manager or environment variables at deploy time.
- Budget guard: Set a GCP billing budget alert at `$2`, `$4`, and `$5`.
