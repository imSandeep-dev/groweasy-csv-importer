"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud } from "lucide-react";

export function CsvUploader({ onFile }: { onFile: (file: File) => void }) {
  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted[0]) onFile(accepted[0]);
    },
    [onFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
    multiple: false,
  });

  return (
    <div
      {...getRootProps()}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-16 text-center transition-colors ${
        isDragActive
          ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
          : "border-zinc-300 bg-white hover:border-zinc-400 dark:bg-zinc-900 dark:border-zinc-700"
      }`}
    >
      <input {...getInputProps()} />
      <UploadCloud className="mb-3 h-10 w-10 text-zinc-400" />
      <p className="font-medium">
        {isDragActive ? "Drop the CSV here" : "Drag & drop a CSV file, or click to browse"}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Any lead export format — Facebook, Google Ads, Excel, CRM, etc.
      </p>
    </div>
  );
}