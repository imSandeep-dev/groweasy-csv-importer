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
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-16 text-center transition-colors ${
          isDragActive
            ? "border-blue-500 bg-blue-50"
            : "border-zinc-300 bg-white hover:border-zinc-400"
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
      <div className="text-center">
        <a
          href="data:text/csv;charset=utf-8,created_at,name,email,country_code,mobile_without_country_code,company,city,state,country,lead_owner,crm_status,crm_note,data_source,possession_time,description%0A2026-05-13%2014:20:48,John%20Doe,john.doe@example.com,+91,9876543210,GrowEasy,Mumbai,Maharashtra,India,test@gmail.com,GOOD_LEAD_FOLLOW_UP,Client%20is%20asking%20to%20reschedule%20demo,,,"
          download="sample_leads.csv"
          className="text-xs text-blue-600 underline hover:text-blue-800"
        >
          Download sample CSV template
        </a>
      </div>
    </div>
  );
}