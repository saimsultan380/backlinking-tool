"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { CopyButton } from "@/components/ui/copy-button";
import { formatShortDate } from "@/lib/utils";

interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export default function ApiAccessPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace, isAuthenticated } = useAppContext();

  const [name, setName] = useState("");
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const { data } = useQuery<{ keys: ApiKeyRow[] }>({
    queryKey: ["api-keys", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/agency/api-keys?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNewRawKey(null);
    if (!isAuthenticated) {
      setError("Sign in with a live Supabase account to generate API keys.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/agency/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: activeWorkspace.id, name }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to create API key");
        return;
      }
      setNewRawKey(json.rawKey);
      setName("");
      await queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    await fetch(`/api/agency/api-keys?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await queryClient.invalidateQueries({ queryKey: ["api-keys"] });
  };

  const keys = data?.keys ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Customer API Access
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Manage SHA-256 hashed Bearer API keys for programmatic access to{" "}
          <code className="font-mono">/api/v1/*</code>.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Key label (e.g. Agency Automation)"
          className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-[13px]"
        />
        <button
          type="submit"
          disabled={creating}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Generate API Key
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
          {error}
        </div>
      )}

      {newRawKey && (
        <div className="rounded-xl border border-green-300 bg-success-bg p-4">
          <p className="text-[13px] font-semibold text-success">
            API Key Created — Copy it now (it will not be shown again):
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 font-mono text-[12px]">
            <span className="truncate">{newRawKey}</span>
            <CopyButton text={newRawKey} />
          </div>
        </div>
      )}

      {/* Keys Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[15px] font-semibold">Workspace API Keys</h2>
        </div>
        <div className="divide-y divide-divider">
          {keys.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-muted-foreground">
              No API keys created yet.
            </p>
          ) : (
            keys.map((k) => (
              <div
                key={k.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]"
              >
                <div className="flex items-center gap-3">
                  <KeyRound className="h-4 w-4 text-primary" />
                  <div>
                    <p className="font-medium">
                      {k.name}{" "}
                      {k.revoked_at && (
                        <span className="ml-1 rounded bg-destructive-bg px-1.5 py-0.5 text-[10px] text-destructive">
                          Revoked
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {k.key_prefix}•••••••• • Created{" "}
                      {formatShortDate(k.created_at)}
                    </p>
                  </div>
                </div>
                {!k.revoked_at && (
                  <button
                    type="button"
                    onClick={() => handleRevoke(k.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[12px] text-destructive hover:bg-destructive-bg"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Endpoint Reference */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-[15px] font-semibold">REST API v1 Reference</h2>
        <div className="mt-3 space-y-2 font-mono text-[12px] text-muted-foreground">
          <p>
            <span className="font-semibold text-primary">GET</span>{" "}
            /api/v1/projects
          </p>
          <p>
            <span className="font-semibold text-primary">GET</span>{" "}
            /api/v1/opportunities?limit=25
          </p>
          <p>
            <span className="font-semibold text-success">POST</span>{" "}
            /api/v1/backlinks/verify
          </p>
        </div>
      </div>
    </div>
  );
}
