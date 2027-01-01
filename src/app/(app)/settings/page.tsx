"use client";

import { useAppContext } from "@/components/providers/app-provider";

export default function WorkspaceSettingsPage() {
  const { activeWorkspace, isAuthenticated } = useAppContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Workspace Settings
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Manage your active workspace configuration and tenant details.
        </p>
      </div>

      <div className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[12px] text-muted-foreground">Workspace Name</p>
            <p className="mt-1 text-[14px] font-medium text-foreground">
              {activeWorkspace.name}
            </p>
          </div>
          <div>
            <p className="text-[12px] text-muted-foreground">Workspace Slug</p>
            <p className="mt-1 font-mono text-[13px] text-foreground">
              {activeWorkspace.slug}
            </p>
          </div>
          <div>
            <p className="text-[12px] text-muted-foreground">Your Role</p>
            <p className="mt-1 text-[14px] capitalize text-foreground">
              {activeWorkspace.role.replace(/_/g, " ")}
            </p>
          </div>
          <div>
            <p className="text-[12px] text-muted-foreground">Auth Mode</p>
            <p className="mt-1 text-[14px] text-foreground">
              {isAuthenticated ? "Live Supabase Session" : "Isolated Demo Mode"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
