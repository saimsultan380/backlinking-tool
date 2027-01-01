"use client";

import Link from "next/link";
import { Briefcase, FileBarChart, Plus } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";

export default function AgencyClientsPage() {
  const { projects, activeWorkspace } = useAppContext();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            Agency Clients
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Client websites and reporting workspaces managed under{" "}
            {activeWorkspace.name}.
          </p>
        </div>
        <Link
          href="/projects"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          Add Client Project
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.length === 0 ? (
          <div className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-[13px] text-muted-foreground">
            No client projects added yet.
          </div>
        ) : (
          projects.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-primary" />
                  <h2 className="text-[15px] font-semibold">{p.name}</h2>
                </div>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {p.normalizedDomain}
                </p>
                <p className="mt-2 text-[12px] text-muted-foreground">
                  {p.country ?? "Global"} • {p.industry ?? "General"}
                </p>
              </div>
              <div className="mt-4 border-t border-divider pt-3">
                <Link
                  href="/agency/reports"
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:underline"
                >
                  <FileBarChart className="h-3.5 w-3.5" />
                  Generate White-Label Report
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
