import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Papa from "papaparse";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ExtractResponse } from "@/types/lead";
import { Button } from "./ui/button";

const COLUMNS: (keyof ExtractResponse["imported"][number])[] = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "crm_note",
  "data_source",
  "possession_time",
  "description",
];

export function ResultTable({ result }: { result: ExtractResponse }) {
    const downloadCsv = () => {
        const csv = Papa.unparse(result.imported);
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "groweasy_crm_leads.csv";
        a.click();
        URL.revokeObjectURL(url);
    };
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Imported Records ({result.totalImported})</h2>
            <Button variant="outline" size="sm" onClick={downloadCsv}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Download CSV
            </Button>
        </div>
        <div className="max-h-112.5 overflow-auto rounded-lg border">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-zinc-100 dark:bg-zinc-900">
              <TableRow>
                {COLUMNS.map((c) => (
                  <TableHead key={c} className="whitespace-nowrap">
                    {c}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.imported.map((lead, i) => (
                <TableRow key={i}>
                  {COLUMNS.map((c) => (
                    <TableCell key={c} className="whitespace-nowrap">
                      {c === "crm_status" && lead[c] ? (
                        <Badge variant="secondary">{lead[c]}</Badge>
                      ) : (
                        String(lead[c] ?? "")
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {result.totalSkipped > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-medium text-red-700 dark:text-red-300">
            Skipped Records ({result.totalSkipped})
          </h2>
          <div className="max-h-75 overflow-auto rounded-lg border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-red-50 dark:bg-red-950">
                <TableRow>
                  <TableHead>Reason</TableHead>
                  <TableHead>Original Row</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.skipped.map((s, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-red-700 dark:text-red-300">
                      {s.reason}
                    </TableCell>
                    <TableCell className="max-w-md truncate whitespace-nowrap">
                      {JSON.stringify(s.row)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}