"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Eye, Link2, Send, X } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { CopyButton } from "@/components/ui/copy-button";
import { formatShortDate } from "@/lib/utils";

interface ContentDoc {
  id: string;
  title: string;
  content_type: string;
  body: string;
  target_url: string;
  anchor_text: string | null;
  approval_status: string;
  version_number: number;
  updated_at: string;
}

interface PublishingAccount {
  id: string;
  platform: string;
  display_name: string;
  site_url: string;
}

export default function ContentLibraryPage() {
  const queryClient = useQueryClient();
  const { activeWorkspace, isAuthenticated } = useAppContext();
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<ContentDoc | null>(null);
  const [publishedUrl, setPublishedUrl] = useState("");
  const [loggingUrl, setLoggingUrl] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const { data: contentData } = useQuery<{ items: ContentDoc[] }>({
    queryKey: ["content-docs", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/content?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: accountsData } = useQuery<{ accounts: PublishingAccount[] }>({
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

  const updateApproval = async (
    id: string,
    approvalStatus: "approved" | "rejected"
  ) => {
    setBanner(null);
    const res = await fetch("/api/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        workspaceId: activeWorkspace.id,
        approvalStatus,
      }),
    });
    if (res.ok) {
      await queryClient.invalidateQueries({ queryKey: ["content-docs"] });
    }
  };

  const handlePublish = async (docId: string) => {
    setBanner(null);
    const accountId =
      selectedAccountId || accountsData?.accounts[0]?.id || "";
    if (!accountId) {
      const targetDoc = docs.find((d) => d.id === docId) ?? null;
      setSelectedDoc(targetDoc);
      setBanner(
        "No WordPress account connected — copy the article from the drawer and paste your live published URL below."
      );
      return;
    }

    const res = await fetch("/api/publishing/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspaceId: activeWorkspace.id,
        documentId: docId,
        publishingAccountId: accountId,
        publishStatus: "publish",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBanner(json.error ?? "Publishing failed");
      return;
    }
    setBanner(
      `Published successfully: ${json.publishedPost?.published_url ?? ""}`
    );
    await queryClient.invalidateQueries({ queryKey: ["content-docs"] });
  };

  const handleLogPublishedUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;
    setBanner(null);
    setLoggingUrl(true);
    try {
      const res = await fetch("/api/content/log-published", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          documentId: selectedDoc.id,
          publishedUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner(json.error ?? "Failed to log published URL");
        return;
      }
      setBanner(
        `Logged & verified on ${json.backlink.source_domain}: ${json.verification.liveStatus.replace(/_/g, " ")}`
      );
      setPublishedUrl("");
      setSelectedDoc(null);
      await queryClient.invalidateQueries({ queryKey: ["content-docs"] });
      await queryClient.invalidateQueries({ queryKey: ["backlinks"] });
    } finally {
      setLoggingUrl(false);
    }
  };

  const docs = contentData?.items ?? [];
  const accounts = accountsData?.accounts ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            Content Library
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Review, copy, approve, and publish or log live backlink URLs.
          </p>
        </div>

        {accounts.length > 0 && (
          <select
            aria-label="Publishing account"
            value={selectedAccountId || accounts[0].id}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="h-9 rounded-lg border border-border bg-card px-3 text-[13px]"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                Publish to: {a.display_name}
              </option>
            ))}
          </select>
        )}
      </div>

      {banner && (
        <div className="rounded-lg border border-border bg-card px-4 py-2.5 text-[13px] text-foreground">
          {banner}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-border bg-table-header">
              <tr>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Title
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Type
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Target URL
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Status
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  Ver.
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Updated
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {docs.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    No content documents yet. Create a campaign in Link Builder
                    to generate drafts.
                  </td>
                </tr>
              ) : (
                docs.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setSelectedDoc(doc)}
                    className="h-12 cursor-pointer hover:bg-muted/40"
                  >
                    <td className="max-w-[220px] truncate px-4 py-2.5 text-[13px] font-medium">
                      {doc.title}
                    </td>
                    <td className="px-4 py-2.5 text-[12px] capitalize text-muted-foreground">
                      {doc.content_type.replace(/_/g, " ")}
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-2.5 text-[12px] text-muted-foreground">
                      {doc.target_url}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={doc.approval_status} />
                    </td>
                    <td className="px-4 py-2.5 text-right text-[12px] tabular-nums">
                      v{doc.version_number}
                    </td>
                    <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                      {formatShortDate(doc.updated_at)}
                    </td>
                    <td
                      className="px-4 py-2.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(doc)}
                          title="View & Copy Content"
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11px] font-medium hover:bg-muted"
                        >
                          <Eye className="h-3 w-3" />
                          View / Copy
                        </button>
                        {doc.approval_status !== "approved" &&
                          doc.approval_status !== "published" && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  updateApproval(doc.id, "approved")
                                }
                                title="Approve"
                                className="rounded-md border border-border p-1.5 text-success hover:bg-success-bg"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateApproval(doc.id, "rejected")
                                }
                                title="Reject"
                                className="rounded-md border border-border p-1.5 text-destructive hover:bg-destructive-bg"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        {doc.approval_status === "approved" &&
                          accounts.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handlePublish(doc.id)}
                              className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-[11px] font-medium text-white hover:bg-primary-hover"
                            >
                              <Send className="h-3 w-3" />
                              Publish
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View / Copy & Log Published URL Drawer */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div
            className="fixed inset-0"
            onClick={() => setSelectedDoc(null)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-border bg-card shadow-2xl">
            <div className="flex items-start justify-between border-b border-border px-6 py-4">
              <div className="min-w-0 pr-4">
                <h2 className="text-[17px] font-semibold text-foreground">
                  {selectedDoc.title}
                </h2>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Target: {selectedDoc.target_url} • Anchor:{" "}
                  {selectedDoc.anchor_text ?? "—"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-foreground">
                    Title
                  </span>
                  <CopyButton text={selectedDoc.title} />
                </div>
                <div className="rounded-lg border border-border bg-background p-3 text-[13px]">
                  {selectedDoc.title}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-foreground">
                    Content Body (Ready to Paste)
                  </span>
                  <CopyButton text={selectedDoc.body} />
                </div>
                <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-background p-3.5 font-sans text-[13px] leading-relaxed text-foreground">
                  {selectedDoc.body}
                </pre>
              </div>

              {selectedDoc.approval_status !== "published" && (
                <form
                  onSubmit={handleLogPublishedUrl}
                  className="space-y-3 rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                    <Link2 className="h-4 w-4 text-primary" />
                    Log Live Published URL (Manual / Custom Site)
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    After pasting this content on Medium, Substack, or any
                    external site, paste the live URL below to verify the
                    backlink and track it in My Backlinks.
                  </p>
                  <input
                    type="url"
                    required
                    value={publishedUrl}
                    onChange={(e) => setPublishedUrl(e.target.value)}
                    placeholder="https://medium.com/@yourprofile/your-article"
                    className="h-9 w-full rounded-lg border border-input bg-card px-3 text-[13px] outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    disabled={loggingUrl}
                    className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                  >
                    {loggingUrl
                      ? "Saving & Verifying..."
                      : "Save & Verify Backlink"}
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
