"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { formatShortDate } from "@/lib/utils";

interface AdminOverviewResponse {
  isSuperAdmin: boolean;
  error?: string;
  plans?: Array<{
    id: string;
    name: string;
    monthly_price_usd: number;
    included_credits: number;
    website_limit: number;
  }>;
  creditPricing?: Array<{
    operation: string;
    label: string;
    credits_cost: number;
  }>;
  auditLogs?: Array<{
    id: string;
    action: string;
    target_type: string;
    target_id: string | null;
    created_at: string;
  }>;
  opportunityCount?: number;
}

export default function SuperAdminPage() {
  const queryClient = useQueryClient();
  const [editingOp, setEditingOp] = useState<string | null>(null);
  const [newCost, setNewCost] = useState<number>(1);

  const { data, isLoading } = useQuery<AdminOverviewResponse>({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const res = await fetch("/api/admin/overview");
      return res.json();
    },
  });

  const savePrice = async (operation: string) => {
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operation, creditsCost: newCost }),
    });
    if (res.ok) {
      setEditingOp(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center text-[13px] text-muted-foreground">
        Checking Super Admin permissions...
      </div>
    );
  }

  if (!data?.isSuperAdmin) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-xl border border-border bg-card p-8 text-center">
        <ShieldAlert className="h-10 w-10 text-warning" />
        <h1 className="mt-3 text-[20px] font-semibold text-foreground">
          Super Admin Access Required
        </h1>
        <p className="mt-1.5 max-w-md text-[13px] text-muted-foreground">
          This protected area is restricted to users with{" "}
          <code className="font-mono">profiles.is_super_admin = true</code> in
          Supabase.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <ShieldCheck className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            Super Admin Control Plane
          </h1>
          <p className="text-[13px] text-muted-foreground">
            Manage global credit pricing, subscription plans, and platform audit
            logs.
          </p>
        </div>
      </div>

      {/* Credit Pricing Editor */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[15px] font-semibold">
            Editable Credit Pricing
          </h2>
        </div>
        <div className="divide-y divide-divider">
          {(data.creditPricing ?? []).map((cp) => (
            <div
              key={cp.operation}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]"
            >
              <div>
                <p className="font-medium">{cp.label}</p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {cp.operation}
                </p>
              </div>
              {editingOp === cp.operation ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={newCost}
                    onChange={(e) => setNewCost(Number(e.target.value))}
                    className="h-8 w-20 rounded-md border border-input bg-background px-2 text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={() => savePrice(cp.operation)}
                    className="h-8 rounded-md bg-primary px-3 text-[12px] font-medium text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingOp(null)}
                    className="h-8 rounded-md border border-border px-2.5 text-[12px]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">
                    {cp.credits_cost} credits
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingOp(cp.operation);
                      setNewCost(cp.credits_cost);
                    }}
                    className="h-7 rounded-md border border-border px-2.5 text-[12px] hover:bg-muted"
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[15px] font-semibold">Admin Audit Log</h2>
        </div>
        <div className="divide-y divide-divider">
          {(data.auditLogs ?? []).length === 0 ? (
            <p className="py-8 text-center text-[13px] text-muted-foreground">
              No administrative actions logged yet.
            </p>
          ) : (
            (data.auditLogs ?? []).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between px-4 py-2.5 text-[13px]"
              >
                <div>
                  <span className="font-medium">{log.action}</span>
                  <span className="ml-2 text-[12px] text-muted-foreground">
                    ({log.target_type}: {log.target_id ?? "—"})
                  </span>
                </div>
                <span className="text-[12px] text-muted-foreground">
                  {formatShortDate(log.created_at)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
