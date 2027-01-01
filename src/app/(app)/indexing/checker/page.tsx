"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, SearchCheck } from "lucide-react";
import type { SitemapCheckResult } from "@/lib/seo/sitemap-checker";

export default function IndexCheckerPage() {
  const [sitemapUrl, setSitemapUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SitemapCheckResult | null>(null);

  const handleCheckSitemap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/tools/sitemap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sitemapUrl, targetUrl }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Sitemap check failed");
        return;
      }
      setResult(json.result);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Index & Sitemap Checker
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Validate XML sitemaps and verify whether target URLs are listed for
          search engine discovery.
        </p>
      </div>

      <form
        onSubmit={handleCheckSitemap}
        className="space-y-4 rounded-xl border border-border bg-card p-5"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">
              XML Sitemap URL
            </label>
            <input
              type="url"
              required
              value={sitemapUrl}
              onChange={(e) => setSitemapUrl(e.target.value)}
              placeholder="https://skyglassiptv-app.com/sitemap.xml"
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">
              Check Specific URL Inclusion (Optional)
            </label>
            <input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://skyglassiptv-app.com/features"
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
        >
          <SearchCheck className="h-4 w-4" />
          {loading ? "Inspecting Sitemap..." : "Inspect XML Sitemap"}
        </button>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {result && (
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-[11px] text-muted-foreground">HTTP Status</p>
              <p className="mt-0.5 text-[18px] font-semibold tabular-nums">
                {result.httpStatus}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-[11px] text-muted-foreground">Sitemap Type</p>
              <p className="mt-0.5 text-[18px] font-semibold">
                {result.type}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-[11px] text-muted-foreground">Total Entries</p>
              <p className="mt-0.5 text-[18px] font-semibold tabular-nums">
                {result.urlCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-[11px] text-muted-foreground">Target Match</p>
              <p className="mt-0.5 text-[14px] font-semibold">
                {result.targetUrlFound === null ? (
                  "Not checked"
                ) : result.targetUrlFound ? (
                  <span className="inline-flex items-center gap-1 text-success">
                    <CheckCircle2 className="h-4 w-4" /> Found
                  </span>
                ) : (
                  <span className="text-destructive">Not in sitemap</span>
                )}
              </p>
            </div>
          </div>

          {result.sampleUrls.length > 0 && (
            <div>
              <h3 className="mb-2 text-[13px] font-semibold">
                Sample Entries ({result.sampleUrls.length} of {result.urlCount})
              </h3>
              <ul className="max-h-60 space-y-1 overflow-y-auto rounded-lg border border-border bg-background p-3 font-mono text-[12px] text-muted-foreground">
                {result.sampleUrls.map((u) => (
                  <li key={u} className="truncate">
                    {u}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
