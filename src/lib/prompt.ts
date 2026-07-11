import { CRM_STATUS_VALUES, DATA_SOURCE_VALUES } from "@/types/lead";

export function buildExtractionPrompt(rows: Record<string, string>[]): string {
  return `You are a CRM data mapping engine for GrowEasy. You will receive an array of raw CSV rows with UNKNOWN, INCONSISTENT column names — they may come from Facebook Lead Ads, Google Ads exports, Excel sheets, real estate CRMs, sales reports, marketing agency CSVs, or manually created spreadsheets.

Your job: map each raw row to the GrowEasy CRM schema below, using your understanding of column meaning (not just exact name matches). Column names may be abbreviated, differently cased, in a different language, or ordered arbitrarily. Infer meaning from header names AND from the values themselves (e.g. a column of values like "9876543210" is a mobile number even if its header is "Contact").

## Output schema (per row)
- created_at: ISO-like date string parsable by JS \`new Date()\`. If no date exists in the row, use "".
- name: lead's full name.
- email: PRIMARY email only (first one found).
- country_code: e.g. "+91". Infer from phone format if present; if ambiguous, default to "+91" only when other signals suggest India, otherwise "".
- mobile_without_country_code: PRIMARY mobile number only, digits only, no country code, no spaces/dashes.
- company: company/organization name if present.
- city, state, country: location fields, mapped independently. Do not guess a value that isn't evidenced in the row.
- lead_owner: the sales rep / owner / assigned-to person, often an email or name.
- crm_status: MUST be exactly one of: ${CRM_STATUS_VALUES.join(", ")}. Infer from any status/stage/disposition column. If nothing indicates status, leave "".
- crm_note: free text — remarks, follow-up notes, comments. ALSO append here: any secondary/extra email addresses, any secondary/extra phone numbers, and any other useful info that doesn't fit a schema field. Join multiple notes with "; ".
- data_source: MUST be exactly one of: ${DATA_SOURCE_VALUES.join(", ")}, or "" if none match confidently. Do NOT guess — only set this if the row clearly references one of these project/source names.
- possession_time: property possession timeframe if this is real-estate data, else "".
- description: any additional descriptive text not captured elsewhere.

## Critical rules
1. If a row has multiple emails: use the first as "email", append the rest into "crm_note" prefixed with "Additional email(s): ".
2. If a row has multiple phone numbers: use the first as "mobile_without_country_code", append the rest into "crm_note" prefixed with "Additional phone(s): ".
3. SKIP a row entirely (omit it from "leads", add to "skipped" instead) if it has NEITHER a valid email NOR a valid mobile number.
4. Every field must be a single-line string — no literal newlines. If source text contains line breaks, replace them with "\\n" escape sequences, never raw newlines.
5. Never invent data. Empty string "" is always the correct fallback over a guess.
6. crm_status and data_source must NEVER contain a value outside their allowed lists above — use "" instead of an approximate match.

## Output format
Return ONLY valid JSON, no markdown fences, no preamble, matching exactly this shape:
{
  "leads": [ { ...schema fields... }, ... ],
  "skipped": [ { "row": <original row object>, "reason": "<short reason>" }, ... ]
}

## Input rows (JSON array, index-preserving)
${JSON.stringify(rows, null, 0)}`;
}