"use client";

import { Users } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";

const ROLES = [
  { role: "Agency Owner", desc: "Full billing, team, projects, and API access" },
  { role: "Workspace Admin", desc: "Manage projects, campaigns, and integrations" },
  { role: "SEO Manager", desc: "Run audits, verify backlinks, approve content" },
  { role: "Team Member", desc: "Create drafts and manage assigned campaigns" },
  { role: "Read-only Client", desc: "View reports and verified backlink progress" },
];

export default function TeamMembersPage() {
  const { activeWorkspace } = useAppContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Team Members & Roles
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Workspace role-based access control for {activeWorkspace.name}.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2.5 border-b border-divider pb-3">
          <Users className="h-4 w-4 text-primary" />
          <h2 className="text-[15px] font-semibold">Active Session Role</h2>
        </div>
        <p className="mt-3 text-[13px]">
          You are currently signed in as{" "}
          <span className="font-semibold capitalize">
            {activeWorkspace.role.replace(/_/g, " ")}
          </span>
          .
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[15px] font-semibold">Supported RBAC Roles</h2>
        </div>
        <div className="divide-y divide-divider">
          {ROLES.map((r) => (
            <div
              key={r.role}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13px]"
            >
              <span className="font-medium">{r.role}</span>
              <span className="text-[12px] text-muted-foreground">{r.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
