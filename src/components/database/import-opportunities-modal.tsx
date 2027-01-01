"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, UploadCloud, X } from "lucide-react";

interface ImportOpportunitiesModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ParsedCsvRow {
  platformName: string;
  homepageUrl: string;
  submissionUrl?: string;
  categorySlug?: string;
  country?: string;
  expectedLinkAttribute?:
    | "follow_eligible"
    | "nofollow"
    | "ugc"
    | "sponsored"
    | "unknown";
  isFree?: boolean;
  difficulty?: "easy" | "medium" | "hard";
}

function parseCsvText(csv: string): ParsedCsvRow[] {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitLine = (line: string) =>
    line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, ""));

  const headers = splitLine(lines[0]).map((h) => h.toLowerCase());
  const rows: ParsedCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const get = (key: string) => {
      const idx = headers.indexOf(key);
      return idx >= 0 ? cols[idx] ?? "" : "";
    };

    const platformName = get("platform_name") || get("name") || cols[0] || "";
    const homepageUrl = get("homepage_url") || get("url") || cols[1] || "";

    if (!platformName || !homepageUrl.startsWith("http")) continue;

    const attrRaw = get("link_attribute").toLowerCase();
    const expectedLinkAttribute = (
      ["follow_eligible", "nofollow", "ugc", "sponsored", "unknown"].includes(
        attrRaw
      )
        ? attrRaw
        : "unknown"
    ) as ParsedCsvRow["expectedLinkAttribute"];

    const diffRaw = get("difficulty").toLowerCase();
    const difficulty = (
      ["easy", "medium", "hard"].includes(diffRaw) ? diffRaw : "medium"
    ) as ParsedCsvRow["difficulty"];

    rows.push({
      platformName,
      homepageUrl,
      submissionUrl: get("submission_url") || undefined,
      categorySlug: get("category") || undefined,
      country: get("country") || "Global",
      expectedLinkAttribute,
      isFree: get("is_free").toLowerCase() !== "false",
      difficulty,
    });
  }

  return rows;
}

export function ImportOpportunitiesModal({
  open,
  onClose,
  onSuccess,
}: ImportOpportunitiesModalProps) {
  const [csvText, setCsvText] = useState(
    "platform_name,homepage_url,submission_url,category,country,link_attribute,is_free,difficulty\n"
  );
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    inserted: number;
    skippedDuplicates: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const parsedRows = parseCsvText(csvText);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setResult(null);
    setError(null);
  };

  const handleImport = async () => {
    setError(null);
    setResult(null);
    if (parsedRows.length === 0) {
      setError(
        "No valid rows detected. Include a header row and valid http/https homepage URLs."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/opportunities/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: parsedRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Import failed");
        return;
      }
      setResult(data);
      onSuccess();
    } catch {
      setError("Network error while importing CSV");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-xl rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-divider pb-3">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-4 w-4 text-primary" />
            <h2 className="text-[16px] font-semibold text-foreground">
              Import Opportunities (CSV)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">
              Upload CSV File
            </label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="block w-full text-[13px] text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-[12px] file:font-medium file:text-foreground hover:file:bg-muted"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[13px] font-medium text-foreground">
                Or Paste CSV Content
              </label>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                {parsedRows.length} valid rows detected
              </span>
            </div>
            <textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-lg border border-input bg-background p-3 font-mono text-[12px] text-foreground outline-none focus:border-primary"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-success-bg p-3 text-[12px] text-success">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Imported <strong>{result.inserted}</strong> new opportunities (
                {result.skippedDuplicates} duplicates skipped).
              </span>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-divider pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-border px-3 text-[13px] font-medium text-foreground hover:bg-muted"
            >
              Close
            </button>
            <button
              type="button"
              disabled={submitting || parsedRows.length === 0}
              onClick={handleImport}
              className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {submitting ? "Importing..." : `Import ${parsedRows.length} Rows`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
