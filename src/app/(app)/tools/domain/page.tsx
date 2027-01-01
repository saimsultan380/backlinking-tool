"use client";

import { useState } from "react";
import { CheckCircle2, Globe } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { normalizeDomain } from "@/lib/utils";

export default function DomainAnalysisPage() {
  const { dashboardMetrics, projects } = useAppContext();
  const [domainInput, setDomainInput] = useState(
    projects[0]?.normalizedDomain ?? ""
  );
  const [result, setResult] = useState<{
    domain: string;
    httpStatus: number;
    finalUrl: string;
    title: string | null;
    robotsTxtFound: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inspectDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const clean = normalizeDomain(domainInput);
      const res = await fetch("/api/tools/website-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: `https://${clean}/` }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Domain check failed");
        return;
      }
      setResult({
        domain: clean,
        httpStatus: json.audit.httpStatus,
        finalUrl: json.audit.finalUrl,
        title: json.audit.title,
        robotsTxtFound: json.audit.robotsTxtFound,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Domain Analysis
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Inspect live domain availability, HTTPS resolution, and workspace
          backlink coverage.
        </p>
      </div>

      <form
        onSubmit={inspectDomain}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row"
      >
        <input
          type="text"
          required
          value={domainInput}
          onChange={(e) => setDomainInput(e.target.value)}
          placeholder="strong8kiptv-uk.com"
          className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-[13px]"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
        >
          <Globe className="h-4 w-4" />
          {loading ? "Checking..." : "Analyze Domain"}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
          {error}
        </div>
      )}

      {result && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-muted-foreground">Domain</p>
            <p className="mt-1 font-semibold">{result.domain}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">HTTP Status</p>
            <p className="mt-1 flex items-center gap-1 font-semibold text-success tabular-nums">
              <CheckCircle2 className="h-4 w-4" /> {result.httpStatus}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">robots.txt</p>
            <p className="mt-1 font-semibold">
              {result.robotsTxtFound ? "Present" : "Missing"}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              Workspace Backlinks
            </p>
            <p className="mt-1 font-semibold tabular-nums">
              {dashboardMetrics.totalBacklinks}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
