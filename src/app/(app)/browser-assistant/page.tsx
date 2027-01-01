"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, CheckCircle2, Pause, Play, Square } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatShortDate } from "@/lib/utils";

interface BrowserSession {
  id: string;
  platform_name: string;
  target_url: string;
  status: string;
  current_step: string;
  published_url: string | null;
  created_at: string;
}

export default function BrowserAssistantPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace, projects, isAuthenticated } = useAppContext();

  const [platformName, setPlatformName] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const { data } = useQuery<{ sessions: BrowserSession[] }>({
    queryKey: ["browser-sessions", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/browser-sessions?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isAuthenticated) {
      setError("Sign in with a live Supabase account to start a browser session.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/browser-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          projectId: projects[0]?.id ?? null,
          platformName,
          targetUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to start session");
        return;
      }
      setPlatformName("");
      setTargetUrl("");
      await queryClient.invalidateQueries({ queryKey: ["browser-sessions"] });
    } finally {
      setCreating(false);
    }
  };

  const updateSession = async (
    id: string,
    status: "running" | "paused_for_user" | "completed" | "terminated"
  ) => {
    await fetch("/api/browser-sessions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        workspaceId: activeWorkspace.id,
        status,
        currentStep:
          status === "paused_for_user"
            ? "Paused for user login / CAPTCHA / OTP verification"
            : status === "completed"
              ? "Submission approved and completed"
              : status === "terminated"
                ? "Session terminated by user"
                : "Running assisted workflow",
      }),
    });
    await queryClient.invalidateQueries({ queryKey: ["browser-sessions"] });
  };

  const sessions = data?.sessions ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Live Browser Assistant
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Isolated Playwright-assisted submission sessions with human takeover
          for login, CAPTCHA, OTP, and final approval.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-info-bg p-3.5 text-[12px] text-info">
        <strong>Worker Architecture:</strong> Browser automation runs in an
        isolated Playwright worker container (see{" "}
        <code className="font-mono">worker/src/index.ts</code>) and always pauses
        when login, CAPTCHA, or manual verification is encountered.
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={createSession}
          className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-4"
        >
          <div className="flex items-center gap-2 border-b border-divider pb-3">
            <Bot className="h-4 w-4 text-primary" />
            <h2 className="text-[15px] font-semibold">Start Assisted Session</h2>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Platform Name
            </label>
            <input
              type="text"
              required
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              placeholder="Product Hunt"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Submission URL
            </label>
            <input
              type="url"
              required
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://www.producthunt.com/posts/new"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="h-9 w-full rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            {creating ? "Initializing..." : "Launch Isolated Session"}
          </button>
        </form>

        <div className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-8">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[15px] font-semibold">Browser Sessions</h2>
          </div>
          <div className="divide-y divide-divider">
            {sessions.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-muted-foreground">
                No browser sessions started yet.
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-foreground">
                        {s.platform_name}
                      </span>
                      <StatusBadge
                        status={
                          s.status === "completed"
                            ? "verified_live"
                            : s.status === "paused_for_user"
                              ? "awaiting_approval"
                              : s.status === "terminated"
                                ? "link_missing"
                                : "pending"
                        }
                      />
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                      {s.current_step} • {formatShortDate(s.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateSession(s.id, "running")}
                      title="Resume"
                      className="rounded-md border border-border p-1.5 hover:bg-muted"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSession(s.id, "paused_for_user")}
                      title="Pause for User"
                      className="rounded-md border border-border p-1.5 hover:bg-muted"
                    >
                      <Pause className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSession(s.id, "completed")}
                      title="Mark Completed"
                      className="rounded-md border border-border p-1.5 text-success hover:bg-success-bg"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSession(s.id, "terminated")}
                      title="Terminate"
                      className="rounded-md border border-border p-1.5 text-destructive hover:bg-destructive-bg"
                    >
                      <Square className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
