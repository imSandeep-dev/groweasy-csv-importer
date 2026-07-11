# GrowEasy CRM CSV Importer

An AI-powered CSV importer that accepts leads exported in **any column layout** (Facebook Lead Ads, Google Ads, Excel sheets, real estate CRMs, manual spreadsheets, etc.) and intelligently maps them into the GrowEasy CRM schema using an LLM.

## Live Demo
- **App:** https://groweasy-csv-importer-mocha.vercel.app/
- **Repo:** https://github.com/imSandeep-dev/groweasy-csv-importer

## Tech Stack
- **Frontend + Backend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **CSV Parsing:** PapaParse
- **Upload UX:** react-dropzone (drag & drop + file picker)
- **AI Extraction:** OpenRouter API — OpenAI-compatible chat completions endpoint
- **Deployment:** Vercel

## How It Works
1. **Upload** — user drags/drops or picks a CSV file. Parsed client-side with PapaParse; no server call yet.
2. **Preview** — raw rows are rendered in a scrollable, sticky-header table exactly as parsed, so the user can sanity-check the file before committing any AI calls.
3. **Confirm Import** — only on explicit confirmation does the frontend call the backend API.
4. **AI Extraction** — the backend batches rows (25 rows/batch, processed with limited concurrency to balance speed against free-tier rate limits) and sends each batch to the LLM with a strict system prompt enforcing:
   - The exact GrowEasy CRM field schema
   - Enum-only values for `crm_status` and `data_source` (empty string if no confident match — never a guessed/invented value)
   - Merging of secondary emails/phone numbers into `crm_note`
   - Skipping any row with neither a valid email nor phone number
   - Escaped newlines so every record stays a single valid CSV/JSON row
5. **Result** — backend returns structured JSON (`imported`, `skipped`, totals); frontend renders both in responsive tables, with skip reasons shown for transparency, plus a CSV export of the final imported records.

## AI Prompt Design Notes
The prompt does **not** rely on column-name matching. It asks the model to infer field meaning from both header text and value shape (e.g. a column of 10-digit numeric strings is a phone number regardless of its header), since real-world exports use wildly inconsistent naming. Enum fields (`crm_status`, `data_source`) are constrained with an explicit "never invent, default to empty string" rule to avoid hallucinated categorizations — this was prioritized over recall, since a wrong CRM status is worse than a missing one.

## Error Handling & Resilience
- Per-batch retry (up to two retries with exponential backoff) if the AI call fails or returns malformed JSON
- Failed batches degrade gracefully: rows in that batch are marked as skipped with a clear reason, rather than failing the whole import
- Server-side validation re-checks every returned enum value against the allowed list — if the model ever returns an out-of-list value, it's coerced to `""` rather than passed through
- Row count capped per upload to keep processing within serverless function time limits
- Real-time per-batch progress indicator during AI processing

## Running Locally

```bash
git clone https://github.com/imSandeep-dev/groweasy-csv-importer.git
cd groweasy-csv-importer
npm install
```

Create `.env.local` in the project root:
```
OPENROUTER_API_KEY=your_openrouter_api_key
```

Get a free key at [openrouter.ai](https://openrouter.ai) — no credit card required.

```bash
npm run dev
```
Visit `http://localhost:3000`.

## Deployment
Deployed on Vercel. To deploy your own copy:
1. Push this repo to GitHub
2. Import it in Vercel
3. Add `OPENROUTER_API_KEY` under Project Settings → Environment Variables
4. Deploy

## CRM Field Reference
| Field | Notes |
|---|---|
| `created_at` | ISO-parsable date string |
| `name` | Lead's full name |
| `email` | Primary email (additional emails appended to `crm_note`) |
| `country_code` | e.g. `+91` |
| `mobile_without_country_code` | Primary mobile, digits only (additional numbers appended to `crm_note`) |
| `company` | Company/organization name |
| `city` / `state` / `country` | Location fields |
| `lead_owner` | Assigned sales rep |
| `crm_status` | One of `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE` |
| `crm_note` | Remarks, follow-ups, extra contact info |
| `data_source` | One of `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots` |
| `possession_time` | Property possession timeframe, if applicable |
| `description` | Any additional descriptive text |

Rows with neither a valid email nor phone number are skipped, and reported in the "Skipped Records" section with a reason.

## Known Limitations (given time constraints)
- No persistent database — results are session-only (stateless by design, per assignment's optional DB note)
- Free-tier LLM rate limits mean very large CSVs (500+ rows) may take longer or hit throttling; row count is capped for reliability in this demo
- No authentication layer (not required by the assignment scope)