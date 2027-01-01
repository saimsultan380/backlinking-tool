"use client";

import { useState } from "react";
import { AlertCircle, Radar } from "lucide-react";
import { formatNumber } from "@/lib/utils";
import type { CompetitorSummary } from "@/lib/integrations/dataforseo";

export default function CompetitorsPage() {
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<CompetitorSummary | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSummary(null);
    setLoading(true);
    try {
      const res = await fetch("/api/monitoring/competitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to analyze competitor");
        return;
      }
      setSummary(json.summary);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Competitor Backlink Analysis
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Query live referring domains and backlink intelligence via DataForSEO.
        </p>
      </div>

      <form
        onSubmit={handleAnalyze}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row"
      >
        <input
          type="text"
          required
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="competitor.com"
          className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
        >
          <Radar className="h-4 w-4" />
          {loading ? "Querying DataForSEO..." : "Analyze Competitor"}
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-muted-foreground">
              Total Backlinks
            </p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">
              {formatNumber(summary.backlinks)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              Referring Domains
            </p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">
              {formatNumber(summary.referringDomains)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Domain Rank</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">
              {formatNumber(summary.rank)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              Broken Backlinks
            </p>
            <p className="mt-1 text-[22px] font-semibold text-destructive tabular-nums">
              {formatNumber(summary.brokenBacklinks)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
