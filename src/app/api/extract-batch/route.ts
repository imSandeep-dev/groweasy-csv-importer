import { NextRequest, NextResponse } from "next/server";
import { extractBatch } from "@/lib/ai";
import type { RawRow } from "@/types/lead";

export async function POST(req: NextRequest) {
  try {
    const { rows } = (await req.json()) as { rows: RawRow[] };
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "No rows provided." }, { status: 400 });
    }
    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json({ error: "Server is missing OPENROUTER_API_KEY." }, { status: 500 });
    }
    const result = await extractBatch(rows);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected server error." },
      { status: 500 }
    );
  }
}