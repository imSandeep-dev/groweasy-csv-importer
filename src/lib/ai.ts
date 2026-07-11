import { buildExtractionPrompt } from "./prompt";
import { CRM_STATUS_VALUES, DATA_SOURCE_VALUES } from "@/types/lead";
import type { CrmLead, RawRow } from "@/types/lead";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "openrouter/free";

interface BatchResult {
  leads: CrmLead[];
  skipped: { row: RawRow; reason: string }[];
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function sanitizeLead(raw: Partial<CrmLead>): CrmLead {
  const status = CRM_STATUS_VALUES.includes(raw.crm_status as any)
    ? (raw.crm_status as CrmLead["crm_status"])
    : "";
  const source = DATA_SOURCE_VALUES.includes(raw.data_source as any)
    ? (raw.data_source as CrmLead["data_source"])
    : "";

  const clean = (v: unknown) =>
    typeof v === "string" ? v.replace(/\r?\n/g, "\\n").trim() : "";

  return {
    created_at: clean(raw.created_at),
    name: clean(raw.name),
    email: clean(raw.email),
    country_code: clean(raw.country_code),
    mobile_without_country_code: clean(raw.mobile_without_country_code),
    company: clean(raw.company),
    city: clean(raw.city),
    state: clean(raw.state),
    country: clean(raw.country),
    lead_owner: clean(raw.lead_owner),
    crm_status: status,
    crm_note: clean(raw.crm_note),
    data_source: source,
    possession_time: clean(raw.possession_time),
    description: clean(raw.description),
  };
}

function extractJson(text: string): any {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found in AI response.");
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function callOpenRouter(prompt: string): Promise<string> {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.1,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`OpenRouter ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty response from OpenRouter.");
  return text;
}

export async function extractBatch(
  rows: RawRow[],
  attempt = 1
): Promise<BatchResult> {
  const prompt = buildExtractionPrompt(rows);

  try {
    const text = await callOpenRouter(prompt);
    const parsed = extractJson(text);

    const leads: CrmLead[] = Array.isArray(parsed.leads)
      ? parsed.leads.map(sanitizeLead).filter((l: CrmLead) => l.email || l.mobile_without_country_code)
      : [];
    const skipped = Array.isArray(parsed.skipped) ? parsed.skipped : [];

    return { leads, skipped };
  } catch (err) {
    if (attempt < 3) {
      await sleep(1500 * attempt); // backoff: 1.5s, 3s
      return extractBatch(rows, attempt + 1);
    }
    return {
      leads: [],
      skipped: rows.map((row) => ({
        row,
        reason: `AI extraction failed after retries: ${
          err instanceof Error ? err.message : "unknown error"
        }`,
      })),
    };
  }
}