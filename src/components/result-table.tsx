import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { ExtractResponse } from "@/types/lead";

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
  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-2 text-sm font-medium">
          Imported Records ({result.totalImported})
        </h2>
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