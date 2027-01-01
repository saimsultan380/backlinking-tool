"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Send,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatShortDate } from "@/lib/utils";

interface IndexingUrlRow {
  id: string;
  url: string;
  domain: string;
  page_role: "source" | "target";
  http_status: number | null;
  technical_indexability: string;
  submission_status: string;
  google_index_status: string;
  last_inspection_at: string | null;
}

export default function SubmitUrlsPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace, projects, isAuthenticated } = useAppContext();

  const [batchName, setBatchName] = useState("Indexability Audit Batch");
  const [projectId, setProjectId] = useState("");
  const [pageRole, setPageRole] = useState<"source" | "target">("source");
  const [rawInput, setRawInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const parsedStats = useMemo(() => {
    const lines = rawInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const valid: string[] = [];
    const invalid: string[] = [];
    const seen = new Set<string>();
    let duplicates = 0;

    for (const line of lines) {
      try {
        const u = new URL(line);
        if (u.protocol !== "http:" && u.protocol !== "https:") {
          invalid.push(line);
          continue;
        }
        if (seen.has(u.toString())) {
          duplicates += 1;
        } else {
          seen.add(u.toString());
          valid.push(u.toString());
        }
      } catch {
        invalid.push(line);
      }
    }

    return {
      totalLines: lines.length,
      validUrls: valid,
      invalidCount: invalid.length,
      duplicatesCount: duplicates,
    };
  }, [rawInput]);

  const { data } = useQuery<{ urls: IndexingUrlRow[] }>({
    queryKey: ["indexing-urls", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/indexing/batches?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed to load indexing URLs");
      return res.json();
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const extracted = text
      .split(/[\r\n,]+/)
      .map((s) => s.trim().replace(/^"|"$/g, ""))
      .filter((s) => s.startsWith("http://") || s.startsWith("https://"));
    setRawInput((prev) => (prev ? `${prev}\n${extracted.join("\n")}` : extracted.join("\n")));
  };

  const handleSubmit = async () => {
    setError(null);
    setSuccessMsg(null);
    if (!isAuthenticated) {
      setError("Sign in with a live Supabase account to run indexability audits.");
      return;
    }
    const chosenProject = projectId || projects[0]?.id;
    if (!chosenProject) {
      setError("Create a Website Project first before submitting URLs.");
      return;
    }
    if (parsedStats.validUrls.length === 0) {
      setError("Enter at least one valid http:// or https:// URL.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/indexing/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          projectId: chosenProject,
          batchName,
          pageRole,
          urls: parsedStats.validUrls.slice(0, 25),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to audit URLs");
        return;
      }
      setSuccessMsg(
        `Completed indexability audit for ${json.processed} ${pageRole} URLs.`
      );
      setRawInput("");
      await queryClient.invalidateQueries({ queryKey: ["indexing-urls"] });
    } finally {
      setSubmitting(false);
    }
  };

  const urlRows = data?.urls ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Submit URLs & Indexability Audit
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Validate HTTP status, robots.txt, meta robots, X-Robots-Tag, and
          canonical signals. Source and target pages are tracked separately.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Input */}
        <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Website Project
              </label>
              <select
                value={projectId || projects[0]?.id || ""}
                onChange={(e) => setProjectId(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[13px]"
              >
                {projects.length === 0 ? (
                  <option value="">No projects yet</option>
                ) : (
                  projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.normalizedDomain})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Batch Name
              </label>
              <input
                type="text"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium">
              URL Classification (Kept Strictly Separate)
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPageRole("source")}
                className={`rounded-lg border p-2.5 text-left text-[12px] transition ${
                  pageRole === "source"
                    ? "border-primary bg-primary-light text-foreground"
                    : "border-border bg-background text-muted-foreground"
                }`}
              >
                <p className="font-semibold">Source Pages</p>
                <p className="mt-0.5 opacity-80">
                  Third-party pages containing your backlinks
                </p>
              </button>
              <button
                type="button"
                onClick={() => setPageRole("target")}
                className={`rounded-lg border p-2.5 text-left text-[12px] transition ${
                  pageRole === "target"
                    ? "border-primary bg-primary-light text-foreground"
                    : "border-border bg-background text-muted-foreground"
                }`}
              >
                <p className="font-semibold">Target Pages</p>
                <p className="mt-0.5 opacity-80">
                  Your own website pages receiving links
                </p>
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[13px] font-medium">
                URLs (one per line, max 25 per synchronous batch)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-primary hover:underline">
                <UploadCloud className="h-3.5 w-3.5" />
                Upload CSV / TXT
                <input
                  type="file"
                  accept=".txt,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={7}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={"https://example.com/article-1\nhttps://example.com/article-2"}
              className="w-full rounded-lg border border-input bg-background p-3 font-mono text-[12px] outline-none focus:border-primary"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-success-bg p-3 text-[12px] text-success">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        {/* Right: Summary & Actions */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 lg:col-span-5">
          <div className="space-y-4">
            <h2 className="text-[16px] font-semibold text-foreground">
              Pre-Flight Validation
            </h2>
            <div className="grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-[11px] text-muted-foreground">Total Entered</p>
                <p className="mt-0.5 text-[20px] font-semibold tabular-nums">
                  {parsedStats.totalLines}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-[11px] text-muted-foreground">Valid Unique</p>
                <p className="mt-0.5 text-[20px] font-semibold text-success tabular-nums">
                  {parsedStats.validUrls.length}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-[11px] text-muted-foreground">Invalid URLs</p>
                <p className="mt-0.5 text-[20px] font-semibold text-destructive tabular-nums">
                  {parsedStats.invalidCount}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-[11px] text-muted-foreground">Duplicates</p>
                <p className="mt-0.5 text-[20px] font-semibold text-muted-foreground tabular-nums">
                  {parsedStats.duplicatesCount}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-background p-3.5 text-[12px] text-muted-foreground">
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Checks Performed
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>SSRF-safe DNS & public IP validation</li>
                <li>HTTP response status & redirect chain</li>
                <li>robots.txt Disallow & meta/header noindex</li>
                <li>Canonical URL mismatch detection</li>
              </ul>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting || parsedStats.validUrls.length === 0}
            onClick={handleSubmit}
            className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting
              ? "Auditing URLs..."
              : `Start Indexability Audit (${Math.min(parsedStats.validUrls.length, 25)})`}
          </button>
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[15px] font-semibold text-foreground">
            Recent Audited URLs
          </h2>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-border bg-table-header">
              <tr>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  URL
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Role
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  HTTP
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Technical Indexability
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Google Index Status
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Last Checked
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {urlRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    {isAuthenticated
                      ? "No URLs audited yet. Submit URLs above to run an indexability audit."
                      : "Sign in with a live Supabase account to view and run persisted indexability audits."}
                  </td>
                </tr>
              ) : (
                urlRows.map((row) => (
                  <tr key={row.id} className="h-12 hover:bg-muted/40">
                    <td className="max-w-[280px] truncate px-4 py-2.5 text-[13px] font-medium text-foreground">
                      {row.url}
                    </td>
                    <td className="px-4 py-2.5 text-[12px] capitalize text-muted-foreground">
                      {row.page_role}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[12px] tabular-nums">
                      {row.http_status ?? "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={row.technical_indexability} />
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={row.google_index_status} />
                    </td>
                    <td className="px-4 py-2.5 text-[12px] whitespace-nowrap text-muted-foreground">
                      {formatShortDate(row.last_inspection_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
