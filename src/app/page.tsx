"use client";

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

  const handleFile = useCallback((file: File) => {
    setError(null);
    Papa.parse<RawRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        if (!res.data.length) {
          setError("CSV appears to be empty or invalid.");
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
    setProgress(10);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      setProgress(80);
    
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Extraction failed on the server.");
      }
      const data: ExtractResponse = await res.json();
      setResult(data);
      setProgress(100);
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
            <RawPreviewTable headers={headers} rows={rows} />
          </div>
        )}

        {step === "processing" && (
          <div className="space-y-3 py-10 text-center">
            <p className="text-sm font-medium">Processing with AI…</p>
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