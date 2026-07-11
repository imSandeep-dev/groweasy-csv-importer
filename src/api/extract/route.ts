import { NextRequest, NextResponse } from "next/server";
import { extractBatch } from "@/lib/ai";
import type { RawRow, ExtractResponse } from "@/types/lead";

const BATCH_SIZE = 15;

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const { rows } = (await req.json()) as { rows: RawRow[] };

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "No rows provided." }, { status: 400 });
    }
    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        { error: "Server is missing OPENROUTER_API_KEY." },
        { status: 500 }
      );
    }

    const batches = chunk(rows, BATCH_SIZE);

    // process batches with limited concurrency to avoid free-tier rate limits
    const CONCURRENCY = 1;
    const results: Awaited<ReturnType<typeof extractBatch>>[] = [];
    for (let i = 0; i < batches.length; i += CONCURRENCY) {
      const slice = batches.slice(i, i + CONCURRENCY);
      const batchResults = await Promise.all(slice.map((b) => extractBatch(b)));
      results.push(...batchResults);
    }

    const imported = results.flatMap((r) => r.leads);
    const skipped = results.flatMap((r) => r.skipped);

    const response: ExtractResponse = {
      imported,
      skipped,
      totalImported: imported.length,
      totalSkipped: skipped.length,
    };

    return NextResponse.json(response);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unexpected server error during extraction.",
      },
      { status: 500 }
    );
  }
}