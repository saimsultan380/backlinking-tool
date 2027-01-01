"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Plus, UploadCloud } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatShortDate } from "@/lib/utils";

interface PublishingAccount {
  id: string;
  platform: string;
  display_name: string;
  site_url: string;
  username: string | null;
  status: string;
  last_validated_at: string | null;
}

export default function PublishingAccountsPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace, isAuthenticated } = useAppContext();

  const [platform, setPlatform] = useState("wordpress");
  const [displayName, setDisplayName] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [username, setUsername] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data } = useQuery<{ accounts: PublishingAccount[] }>({
    queryKey: ["publishing-accounts", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/publishing/accounts?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!isAuthenticated) {
      setError("Sign in with a live Supabase account first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/publishing/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          platform,
          displayName,
          siteUrl,
          username,
          secret,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to connect account");
        return;
      }
      setSuccess(`Connected ${json.account.display_name} successfully.`);
      setDisplayName("");
      setSiteUrl("");
      setUsername("");
      setSecret("");
      await queryClient.invalidateQueries({ queryKey: ["publishing-accounts"] });
    } finally {
      setSubmitting(false);
    }
  };

  const accounts = data?.accounts ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Publishing Accounts
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Connect authorized WordPress, Wix, or Blogger properties. Credentials
          are encrypted at rest with AES-256-GCM.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleConnect}
          className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-divider pb-3">
            <Plus className="h-4 w-4 text-primary" />
            <h2 className="text-[15px] font-semibold">
              Connect Publishing Site
            </h2>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-success-bg p-3 text-[12px] text-success">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Platform
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[13px]"
            >
              <option value="wordpress">Self-Hosted WordPress (REST API)</option>
              <option value="wix">Wix Blog (OAuth)</option>
              <option value="blogger">Blogger (Google OAuth)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Account Display Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="My Tech Blog"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Site URL
            </label>
            <input
              type="url"
              required
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              placeholder="https://myblog.example.com"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              WordPress Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="editor"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium">
              Application Password / Token
            </label>
            <input
              type="password"
              required
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="xxxx xxxx xxxx xxxx"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            <UploadCloud className="h-4 w-4" />
            {submitting ? "Validating..." : "Validate & Connect"}
          </button>
        </form>

        <div className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-7">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[15px] font-semibold">Connected Accounts</h2>
          </div>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border bg-table-header">
                <tr>
                  <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                    Account
                  </th>
                  <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                    Platform
                  </th>
                  <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                    Status
                  </th>
                  <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                    Validated
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {accounts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-10 text-center text-[13px] text-muted-foreground"
                    >
                      No publishing accounts connected yet.
                    </td>
                  </tr>
                ) : (
                  accounts.map((acc) => (
                    <tr key={acc.id} className="h-12">
                      <td className="px-4 py-2.5">
                        <p className="text-[13px] font-medium">
                          {acc.display_name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {acc.site_url}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 text-[12px] capitalize">
                        {acc.platform}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status="verified_live" />
                      </td>
                      <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                        {formatShortDate(acc.last_validated_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
