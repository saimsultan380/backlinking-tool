"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { CopyButton } from "@/components/ui/copy-button";

export default function OutreachPage() {
  const { projects } = useAppContext();
  const activeProject = projects[0];
  const [recipientSite, setRecipientSite] = useState("editorial-site.com");
  const [contactName, setContactName] = useState("Editor");
  const [topic, setTopic] = useState("Streaming & Smart TV Setup Guide");

  const pitchText = `Hi ${contactName},\n\nI was reviewing your resources on ${recipientSite} and noticed your coverage around ${topic}.\n\nWe recently published an updated, practical resource on ${activeProject?.websiteUrl ?? "our site"} that could be a helpful reference for your readers.\n\nHappy to share a brief summary or contribute an original section if it fits your editorial guidelines.\n\nBest regards,\n${activeProject?.name ?? "ApexRank Team"}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Outreach Manager
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Prepare personalized manual outreach pitches for guest posts, resource
          pages, and broken-link replacements.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-divider pb-3">
            <Mail className="h-4 w-4 text-primary" />
            <h2 className="text-[15px] font-semibold">Pitch Variables</h2>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium">
              Target Website
            </label>
            <input
              type="text"
              value={recipientSite}
              onChange={(e) => setRecipientSite(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium">
              Recipient Name
            </label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium">
              Topic / Resource Context
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-divider pb-3">
            <h2 className="text-[15px] font-semibold">Generated Pitch Draft</h2>
            <CopyButton text={pitchText} />
          </div>
          <pre className="whitespace-pre-wrap rounded-lg border border-border bg-background p-4 font-sans text-[13px] leading-relaxed text-foreground">
            {pitchText}
          </pre>
        </div>
      </div>
    </div>
  );
}
