"use client";

import { Activity } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";

export default function ActivityPage() {
  const { dashboardMetrics, activeWorkspace } = useAppContext();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Activity History
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Chronological audit trail of actions in {activeWorkspace.name}.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="divide-y divide-divider">
          {dashboardMetrics.recentActivity.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-muted-foreground">
              No activity recorded yet.
            </div>
          ) : (
            dashboardMetrics.recentActivity.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 px-5 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
                    <Activity className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-foreground">
                      {item.summary}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.actor} • {item.eventType}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[12px] text-muted-foreground">
                  {item.timestamp}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
