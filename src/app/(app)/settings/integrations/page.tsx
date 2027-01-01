"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Plug,
  RefreshCw,
  Send,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";

interface IndexNowConnection {
  id: string;
  project_id: string;
  host: string;
  api_key: string;
  key_location: string;
  key_verified: boolean;
  last_verified_at: string | null;
}

export default function IntegrationsPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace, projects, isAuthenticated } = useAppContext();

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [indexNowUrls, setIndexNowUrls] = useState("");
  const [feedback, setFeedback] = useState<{
    tone: "info" | "error" | "success";
    message: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const projectId = selectedProjectId || projects[0]?.id || "";
  const activeProject = projects.find((p) => p.id === projectId);

  const { data: gscData } = useQuery<{
    configured: boolean;
    connection: { connected_email: string | null; status: string } | null;
  }>({
    queryKey: ["gsc-status", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/integrations/gsc?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed to check GSC");
      return res.json();
    },
  });

  const { data: indexNowData } = useQuery<{
    connections: IndexNowConnection[];
  }>({
    queryKey: ["indexnow-status", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/integrations/indexnow?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed to load IndexNow");
      return res.json();
    },
  });

  const currentIndexNow = indexNowData?.connections.find(
    (c) => c.project_id === projectId
  );

  const handleConnectGsc = async () => {
    setFeedback(null);
    if (!isAuthenticated) {
      setFeedback({
        tone: "error",
        message: "Sign in with a live Supabase account first.",
      });
      return;
    }
    const res = await fetch("/api/integrations/gsc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId: activeWorkspace.id }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({
        tone: "error",
        message: json.error ?? "Google Search Console OAuth is not configured.",
      });
      return;
    }
    window.location.href = json.authUrl;
  };

  const runIndexNowAction = async (
    action: "generate_key" | "verify_key" | "submit_urls"
  ) => {
    setFeedback(null);
    if (!isAuthenticated || !activeProject) {
      setFeedback({
        tone: "error",
        message: "Sign in and select a Website Project first.",
      });
      return;
    }

    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        action,
        workspaceId: activeWorkspace.id,
        projectId: activeProject.id,
      };
      if (action === "generate_key") {
        payload.host = activeProject.normalizedDomain;
      }
      if (action === "submit_urls") {
        const urls = indexNowUrls
          .split(/\r?\n/)
          .map((u) => u.trim())
          .filter((u) => u.startsWith("http"));
        if (urls.length === 0) {
          setFeedback({
            tone: "error",
            message: "Enter at least one valid URL to notify via IndexNow.",
          });
          return;
        }
        payload.urls = urls;
      }

      const res = await fetch("/api/integrations/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          message: json.error ?? "IndexNow request failed",
        });
        return;
      }

      if (action === "verify_key") {
        setFeedback({
          tone: json.verification.verified ? "success" : "error",
          message: json.verification.message,
        });
      } else if (action === "submit_urls") {
        setFeedback({
          tone: json.result.ok ? "success" : "error",
          message: json.result.summary,
        });
        setIndexNowUrls("");
      } else {
        setFeedback({
          tone: "success",
          message: "Generated new IndexNow verification key.",
        });
      }

      await queryClient.invalidateQueries({ queryKey: ["indexnow-status"] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Integrations
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Connect Google Search Console and IndexNow for owned-domain inspection
          and search engine discovery.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 text-[13px] ${
            feedback.tone === "error"
              ? "border-red-200 bg-destructive-bg text-destructive"
              : feedback.tone === "success"
                ? "border-green-200 bg-success-bg text-success"
                : "border-border bg-card text-foreground"
          }`}
        >
          {feedback.tone === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Google Search Console */}
        <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-5">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-primary">
                  <Plug className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-foreground">
                    Google Search Console
                  </h2>
                  <p className="text-[12px] text-muted-foreground">
                    URL Inspection API & Search Performance
                  </p>
                </div>
              </div>
              <StatusBadge
                status={
                  gscData?.connection?.status === "connected"
                    ? "verified_live"
                    : "pending"
                }
              />
            </div>

            <p className="text-[13px] leading-relaxed text-secondary-foreground">
              Inspects index verdict, coverage state, canonical selection, and
              last crawl date for properties verified in your Google Search
              Console account. The URL Inspection API is strictly for inspection
              and does not submit URLs for indexing.
            </p>

            {isAuthenticated && gscData && !gscData.configured && (
              <div className="rounded-lg border border-amber-500/20 bg-warning-bg p-3 text-[12px] text-warning">
                <strong>Credentials unconfigured:</strong> Add{" "}
                <code className="font-mono">GOOGLE_CLIENT_ID</code>,{" "}
                <code className="font-mono">GOOGLE_CLIENT_SECRET</code>, and{" "}
                <code className="font-mono">GOOGLE_REDIRECT_URI</code> in{" "}
                <code className="font-mono">.env.local</code> to enable OAuth.
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-divider pt-4">
            <button
              type="button"
              onClick={handleConnectGsc}
              className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
            >
              Connect Google Search Console
            </button>
          </div>
        </div>

        {/* IndexNow */}
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-primary">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-[16px] font-semibold text-foreground">
                  IndexNow Protocol
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Bing, Yandex, Seznam, Naver notifications
                </p>
              </div>
            </div>
            <StatusBadge
              status={
                currentIndexNow?.key_verified ? "verified_live" : "pending"
              }
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground">
              Select Owned Project
            </label>
            <select
              value={projectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[13px]"
            >
              {projects.length === 0 ? (
                <option value="">No projects available</option>
              ) : (
                projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.normalizedDomain})
                  </option>
                ))
              )}
            </select>
          </div>

          {currentIndexNow ? (
            <div className="space-y-3 rounded-lg border border-border bg-background p-3 text-[12px]">
              <div>
                <span className="text-muted-foreground">Key File URL:</span>
                <p className="mt-0.5 break-all font-mono text-foreground">
                  {currentIndexNow.key_location}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">
                  File Contents (must match exactly):
                </span>
                <p className="mt-0.5 font-mono font-medium text-foreground">
                  {currentIndexNow.api_key}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runIndexNowAction("verify_key")}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-[12px] font-medium hover:bg-muted"
                >
                  <RefreshCw className="h-3 w-3" />
                  Verify Hosted Key
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runIndexNowAction("generate_key")}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-[12px] font-medium text-muted-foreground hover:bg-muted"
                >
                  Regenerate Key
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy || !activeProject}
              onClick={() => runIndexNowAction("generate_key")}
              className="h-9 rounded-lg border border-border bg-background px-3.5 text-[13px] font-medium hover:bg-muted disabled:opacity-50"
            >
              Generate IndexNow Key
            </button>
          )}

          {currentIndexNow?.key_verified && (
            <div className="space-y-2 border-t border-divider pt-3">
              <label className="block text-[12px] font-medium">
                Notify Updated URLs (never counts as Google indexing)
              </label>
              <textarea
                rows={3}
                value={indexNowUrls}
                onChange={(e) => setIndexNowUrls(e.target.value)}
                placeholder={`https://${currentIndexNow.host}/new-page`}
                className="w-full rounded-lg border border-input bg-background p-2.5 font-mono text-[12px]"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => runIndexNowAction("submit_urls")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
              >
                <Send className="h-3.5 w-3.5" />
                Send IndexNow Notification
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
