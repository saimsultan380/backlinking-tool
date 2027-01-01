"use client";

import { useState } from "react";
import { AlertCircle, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

type ToolType = "http_status" | "robots_txt" | "meta_tags" | "internal_links";

const TOOLS: Array<{ id: ToolType; label: string }> = [
  { id: "http_status", label: "HTTP & Redirect Checker" },
  { id: "robots_txt", label: "Robots.txt Checker" },
  { id: "meta_tags", label: "Meta & Canonical Checker" },
  { id: "internal_links", label: "Internal Link Checker" },
];

export default function TechnicalSeoToolsPage() {
  const [tool, setTool] = useState<ToolType>("http_status");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<Record<string, unknown> | null>(null);

  const runTool = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOutput(null);
    setLoading(true);
    try {
      const res = await fetch("/api/tools/technical", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, url }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Check failed");
        return;
      }
      setOutput(json.result);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Technical SEO Tools
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          SSRF-protected live inspection for HTTP headers, redirects,
          robots.txt, meta tags, canonicals, and links.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTool(t.id);
              setOutput(null);
              setError(null);
            }}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[13px] font-medium transition",
              tool === t.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={runTool}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row"
      >
        <input
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://skyglassiptv-app.com/"
          className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
        >
          <Wrench className="h-4 w-4" />
          {loading ? "Running..." : "Run Check"}
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {output && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-3 text-[14px] font-semibold text-foreground">
            Inspection Output
          </h2>
          <pre className="max-h-[420px] overflow-auto rounded-lg border border-border bg-background p-4 font-mono text-[12px] text-foreground">
            {JSON.stringify(output, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
