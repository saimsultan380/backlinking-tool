"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardMetrics } from "@/types/database";
import { cn, formatNumber } from "@/lib/utils";

interface DashboardChartsProps {
  metrics: DashboardMetrics;
}

export function DashboardCharts({ metrics }: DashboardChartsProps) {
  const [visibleSeries, setVisibleSeries] = useState({
    totalBacklinks: true,
    verifiedBacklinks: true,
    referringDomains: true,
  });

  const totalIndexedPool = metrics.indexingDistribution.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const maxAttributeCount = Math.max(
    ...metrics.linkAttributes.map((item) => item.count),
    1
  );

  return (
    <div className="space-y-5">
      {/* Row 1: 65% Backlink Growth + 35% Indexing Status Donut */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-xl border border-border bg-card p-5 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-foreground">
                Backlink Growth Overview
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Cumulative backlinks, verified live links, and referring domains
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                {
                  key: "totalBacklinks" as const,
                  label: "Total Backlinks",
                  color: "bg-[#2563EB]",
                },
                {
                  key: "verifiedBacklinks" as const,
                  label: "Verified Live",
                  color: "bg-[#16A34A]",
                },
                {
                  key: "referringDomains" as const,
                  label: "Ref Domains",
                  color: "bg-[#0D9488]",
                },
              ].map((item) => {
                const active = visibleSeries[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setVisibleSeries((prev) => ({
                        ...prev,
                        [item.key]: !prev[item.key],
                      }))
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium transition",
                      active
                        ? "border-border bg-background text-foreground"
                        : "border-transparent bg-muted/50 text-muted-foreground opacity-60"
                    )}
                  >
                    <span className={cn("h-2 w-2 rounded-full", item.color)} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={metrics.growthSeries}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradVerified" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#16A34A" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--divider)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                {visibleSeries.totalBacklinks && (
                  <Area
                    type="monotone"
                    dataKey="totalBacklinks"
                    name="Total Backlinks"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fill="url(#gradTotal)"
                    isAnimationActive={false}
                  />
                )}
                {visibleSeries.verifiedBacklinks && (
                  <Area
                    type="monotone"
                    dataKey="verifiedBacklinks"
                    name="Verified Live"
                    stroke="#16A34A"
                    strokeWidth={2}
                    fill="url(#gradVerified)"
                    isAnimationActive={false}
                  />
                )}
                {visibleSeries.referringDomains && (
                  <Area
                    type="monotone"
                    dataKey="referringDomains"
                    name="Referring Domains"
                    stroke="#0D9488"
                    strokeWidth={2}
                    fillOpacity={0}
                    isAnimationActive={false}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Indexing Status Donut */}
        <div className="rounded-xl border border-border bg-card p-5 xl:col-span-4">
          <div>
            <h2 className="text-[16px] font-semibold text-foreground">
              Indexing Status
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Mutually exclusive source-page evidence
            </p>
          </div>

          <div className="relative mt-2 h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.indexingDistribution}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {metrics.indexingDistribution.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[22px] font-semibold text-foreground tabular-nums">
                {formatNumber(totalIndexedPool)}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Tracked URLs
              </span>
            </div>
          </div>

          <div className="mt-2 space-y-2">
            {metrics.indexingDistribution.map((item) => {
              const pct =
                totalIndexedPool > 0
                  ? ((item.count / totalIndexedPool) * 100).toFixed(1)
                  : "0.0";
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between text-[12px]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-foreground">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-medium text-foreground">
                      {formatNumber(item.count)}
                    </span>
                    <span className="w-11 text-right text-muted-foreground">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: New vs Lost Backlinks + Link Attributes */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold text-foreground">
                New vs. Lost Backlinks
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Daily newly discovered links versus confirmed lost links
              </p>
            </div>
            <div className="flex items-center gap-3 text-[12px]">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-[#16A34A]" /> New
              </span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> Lost
              </span>
            </div>
          </div>

          <div className="mt-4 h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.newVsLostSeries}
                stackOffset="sign"
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--divider)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine y={0} stroke="var(--border)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="newLinks"
                  name="New Backlinks"
                  stackId="a"
                  fill="#16A34A"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="lostLinks"
                  name="Lost Backlinks"
                  stackId="a"
                  fill="#DC2626"
                  radius={[0, 0, 4, 4]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-5">
          <div>
            <h2 className="text-[16px] font-semibold text-foreground">
              Link Attributes Distribution
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Observed HTML rel attributes across verified placements
            </p>
          </div>

          <div className="mt-5 space-y-3.5">
            {metrics.linkAttributes.map((attr) => {
              const widthPct = Math.round(
                (attr.count / maxAttributeCount) * 100
              );
              const totalShare = (
                (attr.count / Math.max(metrics.totalBacklinks, 1)) *
                100
              ).toFixed(1);

              return (
                <div key={attr.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-foreground">
                      {attr.label}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      <strong className="font-medium text-foreground">
                        {formatNumber(attr.count)}
                      </strong>{" "}
                      ({totalShare}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: attr.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
