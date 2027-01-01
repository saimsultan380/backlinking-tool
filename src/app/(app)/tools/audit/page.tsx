"use client";

import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";

interface WebsiteAuditResult {
  finalUrl: string;
  httpStatus: number;
  isHttps: boolean;
  title: string | null;
  metaDescription: string | null;
  metaRobots: string | null;
  canonical: string | null;
  h1Tags: string[];
  jsonLdCount: number;
  internalLinks: number;
  externalLinks: number;
  robotsTxtFound: boolean;
  sitemaps: string[];
  redirectChain: string[];
  issues: Array<{ severity: "error" | "warning" | "info"; message: string }>;
}

export default function WebsiteAuditPage() {
  const { projects, activeProjectId } = useAppContext();
  const defaultUrl =
    (activeProjectId !== "all"
      ? projects.find((p) => p.id === activeProjectId)?.websiteUrl
      : projects[0]?.websiteUrl) ?? "";

  const [url, setUrl] = useState(defaultUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audit, setAudit] = useState<WebsiteAuditResult | null>(null);

  const runAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAudit(null);
    setLoading(true);
    try {
      const res = await fetch("/api/tools/website-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Audit failed");
        return;
      }
      setAudit(json.audit);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Website Audit
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Run a live technical SEO audit covering HTTPS, status codes,
          headings, canonicals, structured data, robots.txt, and sitemaps.
        </p>
      </div>

      <form
        onSubmit={runAudit}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row"
      >
        <input
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://strong8kiptv-uk.com/"
          className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
        >
          <ShieldAlert className="h-4 w-4" />
          {loading ? "Auditing..." : "Run Website Audit"}
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {audit && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-[11px] text-muted-foreground">HTTP Status</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums">
                {audit.httpStatus}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-[11px] text-muted-foreground">HTTPS</p>
              <p className="mt-1 text-[16px] font-semibold">
                {audit.isHttps ? "Enabled" : "Missing"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-[11px] text-muted-foreground">
                Internal / External Links
              </p>
              <p className="mt-1 text-[18px] font-semibold tabular-nums">
                {audit.internalLinks} / {audit.externalLinks}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-[11px] text-muted-foreground">
                Structured Data (JSON-LD)
              </p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums">
                {audit.jsonLdCount}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-border bg-card p-5">
              <h2 className="text-[15px] font-semibold">On-Page Signals</h2>
              <dl className="space-y-2.5 text-[13px]">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Title</dt>
                  <dd className="font-medium">{audit.title ?? "Missing"}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">
                    Meta Description
                  </dt>
                  <dd className="text-secondary-foreground">
                    {audit.metaDescription ?? "Missing"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">
                    Canonical URL
                  </dt>
                  <dd className="truncate font-mono text-[12px]">
                    {audit.canonical ?? "Missing"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">
                    H1 Headings ({audit.h1Tags.length})
                  </dt>
                  <dd className="text-[12px]">
                    {audit.h1Tags.join(" | ") || "None"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">
                    Sitemaps in robots.txt
                  </dt>
                  <dd className="font-mono text-[12px]">
                    {audit.sitemaps.length > 0
                      ? audit.sitemaps.join(", ")
                      : "None detected"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-card p-5">
              <h2 className="text-[15px] font-semibold">
                Detected Issues ({audit.issues.length})
              </h2>
              {audit.issues.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg bg-success-bg p-3 text-[13px] text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  No critical on-page issues detected!
                </div>
              ) : (
                <div className="space-y-2">
                  {audit.issues.map((iss, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 rounded-lg border border-border bg-background p-3 text-[12px]"
                    >
                      {iss.severity === "error" ? (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                      ) : iss.severity === "warning" ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                      ) : (
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
                      )}
                      <span>{iss.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
