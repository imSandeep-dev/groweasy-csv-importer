"use client";

import { chunk } from "@/lib/chunk";
import type { CrmLead } from "@/types/lead";
import { useState, useCallback } from "react";
import Papa from "papaparse";
import { CsvUploader } from "../components/csv-uploader";
import { RawPreviewTable } from "../components/raw-preview-table";
import { ResultTable } from "../components/result-table";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { RawRow, ExtractResponse } from "@/types/lead";

type Step = "upload" | "preview" | "processing" | "result";

export default function Home() {
  const [step, setStep] = useState<Step>("upload");
  const [rows, setRows] = useState<RawRow[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [result, setResult] = useState<ExtractResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentBatch, setCurrentBatch] = useState(0);
  const [totalBatches, setTotalBatches] = useState(0);
  const [fileName, setFileName] = useState<string>("");

  const handleFile = useCallback((file: File) => {
    setError(null);
    setFileName(file.name);
    Papa.parse<RawRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        if (!res.data.length) {
          setError("CSV appears to be empty or invalid.");
          return;
        }

        if (!file.name.toLowerCase().endsWith(".csv")) {
          setError("Please upload a valid .csv file.");
          return;
        }
        if (res.data.length > 200) {
          setError("This demo supports up to 200 rows at a time. Please split larger files.");
          return;
        }

        setHeaders(res.meta.fields ?? []);
        setRows(res.data);
        setStep("preview");
      },
      error: (err) => setError(`Failed to parse CSV: ${err.message}`),
    });
  }, []);

  const handleConfirm = async () => {
  setStep("processing");
  setError(null);
  setProgress(0);
  try {
    const batches = chunk(rows, 25); // bigger batches = fewer round trips
    let imported: CrmLead[] = [];
    let skipped: { row: RawRow; reason: string }[] = [];
    let completed = 0;
    const CONCURRENCY = 2; // safe under OpenRouter's 20 req/min free limit

    for (let i = 0; i < batches.length; i += CONCURRENCY) {
      const slice = batches.slice(i, i + CONCURRENCY);
      const results = await Promise.all(
        slice.map(async (batch) => {
          const res = await fetch("/api/extract-batch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rows: batch }),
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error || "A batch failed to process.");
          }
          return res.json();
        })
      );
      for (const data of results) {
        imported = imported.concat(data.leads ?? []);
        skipped = skipped.concat(data.skipped ?? []);
      }
      completed += slice.length;
      setProgress(Math.round((completed / batches.length) * 100));
    }

      setResult({ imported, skipped, totalImported: imported.length, totalSkipped: skipped.length });
      setStep("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStep("preview");
    }
  };

  const reset = () => {
    setStep("upload");
    setRows([]);
    setHeaders([]);
    setResult(null);
    setError(null);
    setProgress(0);
    setCurrentBatch(0);
    setTotalBatches(0);
    setFileName("");
  };

  return (
    <main className="min-h-screen bg-zinc-50 dark:bg-zinc-950 px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            GrowEasy CRM CSV Importer
          </h1>
          <p className="text-sm text-muted-foreground">
            Upload any lead CSV — AI maps it to GrowEasy CRM format automatically.
          </p>
        </header>

        {error && (
          <div className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">
            {error}
          </div>
        )}

        {step === "upload" && <CsvUploader onFile={handleFile} />}

        {step === "preview" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {rows.length} rows detected. Review before confirming import.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={reset}>
                  Upload different file
                </Button>
                <Button onClick={handleConfirm}>Confirm Import</Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{fileName} · {rows.length} rows</p>
            <RawPreviewTable headers={headers} rows={rows} />
          </div>
        )}

        {step === "processing" && (
          <div className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium">
              {totalBatches > 0
                ? `Processing batch ${currentBatch} of ${totalBatches}…`
                : "Processing…"}
            </p>
            <Progress value={progress} className="mx-auto max-w-md" />
          </div>
        )}

        {step === "result" && result && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-3 text-sm">
                <span className="rounded-full bg-green-100 px-3 py-1 font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
                  Imported: {result.totalImported}
                </span>
                <span className="rounded-full bg-red-100 px-3 py-1 font-medium text-red-800 dark:bg-red-900 dark:text-red-200">
                  Skipped: {result.totalSkipped}
                </span>
              </div>
              <Button variant="outline" onClick={reset}>
                Import another file
              </Button>
            </div>
            <ResultTable result={result} />
          </div>
        )}
      </div>
    </main>
  );
}