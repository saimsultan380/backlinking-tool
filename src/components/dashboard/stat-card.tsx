"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { cn, formatNumber } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: number;
  subtitle: string;
  changePercent?: number | null;
  invertTrend?: boolean;
  icon: LucideIcon;
  sparklineData: number[];
  sparklineColor: string;
  href: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  changePercent,
  invertTrend = false,
  icon: Icon,
  sparklineData,
  sparklineColor,
  href,
}: StatCardProps) {
  const hasChange = changePercent !== null && changePercent !== undefined;
  const isPositiveNumber = (changePercent ?? 0) >= 0;
  const isGood = invertTrend ? !isPositiveNumber : isPositiveNumber;

  const chartData = sparklineData.map((val, idx) => ({ idx, val }));
  const gradientId = `spark-${title.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;

  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition hover:border-primary/40 hover:shadow-xs sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-muted-foreground">
            {title}
          </p>
          <p className="mt-1.5 text-[28px] leading-tight font-semibold tracking-tight text-foreground tabular-nums">
            {formatNumber(value)}
          </p>
        </div>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition group-hover:border-primary/30 group-hover:text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {hasChange ? (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                isGood
                  ? "bg-success-bg text-success"
                  : "bg-destructive-bg text-destructive"
              )}
            >
              {isPositiveNumber ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {Math.abs(changePercent ?? 0).toFixed(1)}%
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              No prior period
            </span>
          )}
          <p className="mt-1 truncate text-[12px] text-muted-foreground">
            {subtitle}
          </p>
        </div>

        <div className="h-10 w-24 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={sparklineColor}
                    stopOpacity={0.22}
                  />
                  <stop
                    offset="100%"
                    stopColor={sparklineColor}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="val"
                stroke={sparklineColor}
                strokeWidth={1.75}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Link>
  );
}
