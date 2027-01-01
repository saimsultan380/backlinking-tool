"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { scoreOpportunityForProject } from "@/lib/ai/opportunity-scorer";
import type { OpportunitiesQueryResponse } from "@/types/opportunities";
import { cn } from "@/lib/utils";

const STEPS = [
  "Project & Target",
  "Select Opportunities",
  "Content Draft",
  "Review & Launch",
];

export default function BacklinkBuilderPage() {
  const router = useRouter();
  const { activeWorkspace, projects, isAuthenticated } = useAppContext();

  const [step, setStep] = useState(0);
  const [projectId, setProjectId] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [objective, setObjective] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [anchorText, setAnchorText] = useState("");
  const [contentType, setContentType] = useState("article");
  const [selectedOppIds, setSelectedOppIds] = useState<string[]>([]);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");

  const [generating, setGenerating] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosenProjectId = projectId || projects[0]?.id || "";
  const chosenProject =
    projects.find((p) => p.id === chosenProjectId) ?? null;

  const { data: oppData } = useQuery<OpportunitiesQueryResponse>({
    queryKey: ["builder-opportunities", activeWorkspace.id],
    queryFn: async () => {
      const res = await fetch(
        `/api/opportunities?page=1&pageSize=25&workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const scoredOpportunities = useMemo(() => {
    return (oppData?.items ?? [])
      .map((opp) => ({
        opp,
        scoring: scoreOpportunityForProject(opp, chosenProject),
      }))
      .sort((a, b) => b.scoring.score - a.scoring.score);
  }, [oppData?.items, chosenProject]);

  const toggleOpp = (id: string) => {
    setSelectedOppIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerateContent = async () => {
    setError(null);
    if (!isAuthenticated || !chosenProject) {
      setError("Sign in and select a Website Project first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          projectName: chosenProject.name,
          websiteUrl: chosenProject.websiteUrl,
          industry: chosenProject.industry,
          targetUrl: targetUrl || chosenProject.websiteUrl,
          anchorText: anchorText || chosenProject.name,
          contentType,
          objective,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "AI generation failed");
        return;
      }
      setDraftTitle(json.generated.title);
      setDraftBody(json.generated.body);
    } finally {
      setGenerating(false);
    }
  };

  const handleLaunch = async (status: "draft" | "active") => {
    setError(null);
    if (!isAuthenticated || !chosenProject) {
      setError("Sign in with a live Supabase account to launch a campaign.");
      return;
    }
    setLaunching(true);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          projectId: chosenProject.id,
          name: campaignName || `${chosenProject.name} Campaign`,
          objective,
          targetUrl: targetUrl || chosenProject.websiteUrl,
          anchorText: anchorText || chosenProject.name,
          contentType,
          draftTitle: draftTitle || `${chosenProject.name} Resource`,
          draftBody:
            draftBody ||
            `Editorial overview of ${chosenProject.name} (${targetUrl || chosenProject.websiteUrl}).`,
          opportunityIds: selectedOppIds,
          status,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to launch campaign");
        return;
      }
      router.push("/campaigns");
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          AI Backlink Builder
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Create targeted backlink campaigns with transparent opportunity
          recommendations and editorial content approval.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[12px] font-medium transition",
              step === idx
                ? "border-primary bg-primary-light text-primary"
                : idx < step
                  ? "border-border bg-card text-foreground"
                  : "border-border bg-card/60 text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px]",
                step === idx
                  ? "bg-primary text-white"
                  : idx < step
                    ? "bg-success text-white"
                    : "bg-muted text-muted-foreground"
              )}
            >
              {idx < step ? <Check className="h-3 w-3" /> : idx + 1}
            </span>
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-6">
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-[16px] font-semibold">
              1. Project & Campaign Target
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Website Project
                </label>
                <select
                  value={chosenProjectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
                >
                  {projects.length === 0 ? (
                    <option value="">No projects yet</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.normalizedDomain})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Campaign Name
                </label>
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="Q1 Authority Directories & Editorial"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Target Landing Page URL
                </label>
                <input
                  type="url"
                  value={targetUrl || chosenProject?.websiteUrl || ""}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://skyglassiptv-app.com/"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Preferred Anchor Text
                </label>
                <input
                  type="text"
                  value={anchorText}
                  onChange={(e) => setAnchorText(e.target.value)}
                  placeholder={chosenProject?.name ?? "Brand Name"}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Campaign Objective
              </label>
              <textarea
                rows={2}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Build verified brand citations and technical guides..."
                className="w-full rounded-lg border border-input bg-background p-3 text-[13px]"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold">
                  2. Recommended Opportunities
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Ranked by ApexRank internal recommendation score (0–100).
                </p>
              </div>
              <span className="text-[12px] font-medium text-primary">
                {selectedOppIds.length} selected
              </span>
            </div>

            <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
              {scoredOpportunities.map(({ opp, scoring }) => {
                const checked = selectedOppIds.includes(opp.id);
                return (
                  <label
                    key={opp.id}
                    className={cn(
                      "flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3 transition",
                      checked
                        ? "border-primary bg-primary-light/50"
                        : "border-border bg-background hover:bg-muted/40"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOpp(opp.id)}
                        className="mt-1"
                      />
                      <div>
                        <p className="text-[13px] font-medium text-foreground">
                          {opp.platformName}{" "}
                          <span className="text-[12px] font-normal text-muted-foreground">
                            ({opp.categoryName})
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {scoring.reasons.join(" • ")}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-border bg-card px-2 py-0.5 text-[12px] font-semibold text-primary tabular-nums">
                      Score {scoring.score}/100
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold">
                  3. Content Generation & Editing
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Generate an original draft with AI or write/edit manually.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  className="h-9 rounded-lg border border-input bg-background px-2.5 text-[12px]"
                >
                  <option value="article">Long-form Article</option>
                  <option value="company_profile">Company Profile</option>
                  <option value="business_description">
                    Business Description
                  </option>
                  <option value="tutorial">Tutorial / Guide</option>
                </select>
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerateContent}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generating ? "Generating..." : "Generate with AI"}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Content Title
              </label>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Enter article or profile title..."
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Content Body (Markdown / HTML)
              </label>
              <textarea
                rows={8}
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder="Write or generate original content referencing your target URL..."
                className="w-full rounded-lg border border-input bg-background p-3 text-[13px]"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-[16px] font-semibold">
              4. Review & Launch Campaign
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-[11px] text-muted-foreground">Project</p>
                <p className="mt-0.5 text-[14px] font-semibold">
                  {chosenProject?.normalizedDomain ?? "—"}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-[11px] text-muted-foreground">
                  Selected Platforms
                </p>
                <p className="mt-0.5 text-[14px] font-semibold tabular-nums">
                  {selectedOppIds.length}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background p-3">
                <p className="text-[11px] text-muted-foreground">
                  Content Status
                </p>
                <p className="mt-0.5 text-[14px] font-semibold">
                  Pending Approval
                </p>
              </div>
            </div>
            <p className="text-[12px] text-muted-foreground">
              Content drafts are saved in the Content Library for human review
              and approval before any automatic publishing occurs.
            </p>
          </div>
        )}

        {/* Wizard Footer */}
        <div className="mt-6 flex items-center justify-between border-t border-divider pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-medium disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
            >
              Next Step
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={launching || selectedOppIds.length === 0}
                onClick={() => handleLaunch("draft")}
                className="h-9 rounded-lg border border-border px-3.5 text-[13px] font-medium hover:bg-muted disabled:opacity-50"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={launching || selectedOppIds.length === 0}
                onClick={() => handleLaunch("active")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {launching ? "Launching..." : "Launch Campaign"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
