"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertCircle,
  ExternalLink,
  FolderKanban,
  Globe,
  Plus,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import type { ProjectSummary } from "@/types/database";

const projectFormSchema = z.object({
  name: z.string().min(2, "Project name is required"),
  websiteUrl: z
    .string()
    .url("Include https:// or http:// (e.g. https://skyglassiptv-app.com/)"),
  country: z.string().optional(),
  industry: z.string().optional(),
});

type ProjectFormValues = z.infer<typeof projectFormSchema>;

const columns: ColumnDef<ProjectSummary>[] = [
  {
    accessorKey: "name",
    header: "Project",
    cell: ({ row }) => (
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
          <Globe className="h-4 w-4" />
        </div>
        <div>
          <p className="font-medium text-foreground">{row.original.name}</p>
          <a
            href={row.original.websiteUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-primary"
          >
            {row.original.normalizedDomain}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "country",
    header: "Target Country",
    cell: ({ row }) => (
      <span className="text-[13px] text-foreground">
        {row.original.country ?? "Global"}
      </span>
    ),
  },
  {
    accessorKey: "industry",
    header: "Industry",
    cell: ({ row }) => (
      <span className="text-[13px] text-muted-foreground">
        {row.original.industry ?? "—"}
      </span>
    ),
  },
  {
    accessorKey: "gscConnected",
    header: "Search Console",
    cell: ({ row }) => (
      <StatusBadge
        status={row.original.gscConnected ? "verified_live" : "pending"}
      />
    ),
  },
];

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const { projects, activeWorkspace, isAuthenticated } = useAppContext();
  const [modalOpen, setModalOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
  });

  const onCreateProject = async (values: ProjectFormValues) => {
    setSubmitError(null);
    if (!isAuthenticated) {
      setSubmitError(
        "Sign in with a live Supabase account to create and persist projects."
      );
      return;
    }

    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspaceId: activeWorkspace.id,
        ...values,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setSubmitError(data.error ?? "Failed to create project");
      return;
    }

    reset();
    setModalOpen(false);
    await queryClient.invalidateQueries({ queryKey: ["workspace-bootstrap"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            Website Projects
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Manage domains, target countries, and Search Console connections for{" "}
            {activeWorkspace.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmitError(null);
            setModalOpen(true);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          Add Website Project
        </button>
      </div>

      <DataTable
        columns={columns}
        data={projects}
        emptyMessage="No website projects yet. Click 'Add Website Project' to add your first domain."
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-divider pb-3">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-primary" />
                <h2 className="text-[16px] font-semibold text-foreground">
                  Add Website Project
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onCreateProject)}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Project Name
                </label>
                <input
                  type="text"
                  placeholder="SkyGlass IPTV App"
                  {...register("name")}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[14px] outline-none focus:border-primary"
                />
                {errors.name && (
                  <p className="mt-1 text-[12px] text-destructive">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                  Website URL
                </label>
                <input
                  type="url"
                  placeholder="https://skyglassiptv-app.com/"
                  {...register("websiteUrl")}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[14px] outline-none focus:border-primary"
                />
                {errors.websiteUrl && (
                  <p className="mt-1 text-[12px] text-destructive">
                    {errors.websiteUrl.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Target Country
                  </label>
                  <input
                    type="text"
                    placeholder="United Kingdom"
                    {...register("country")}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[14px] outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Industry
                  </label>
                  <input
                    type="text"
                    placeholder="Digital streaming"
                    {...register("industry")}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[14px] outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-divider pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 rounded-lg border border-border px-3 text-[13px] font-medium text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                >
                  {isSubmitting ? "Saving..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
