"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Coins, CreditCard, ShieldCheck } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { formatNumber, formatShortDate } from "@/lib/utils";

interface Plan {
  id: string;
  slug: string;
  name: string;
  monthly_price_usd: number;
  annual_price_usd: number;
  included_credits: number;
  website_limit: number;
  team_member_limit: number;
  monitoring_frequency: string;
  white_label_enabled: boolean;
  api_access_enabled: boolean;
}

interface CreditPricingItem {
  operation: string;
  label: string;
  credits_cost: number;
  description: string | null;
}

interface LedgerRow {
  id: string;
  entry_type: string;
  amount: number;
  balance_after: number;
  operation: string;
  created_at: string;
}

export default function BillingPage() {
  const { activeWorkspace, dashboardMetrics, isAuthenticated } =
    useAppContext();

  const { data } = useQuery<{
    plans: Plan[];
    creditPricing: CreditPricingItem[];
    wallet: {
      available_credits: number;
      reserved_credits: number;
      monthly_allowance: number;
    } | null;
    ledger: LedgerRow[];
  }>({
    queryKey: ["billing", activeWorkspace.id, isAuthenticated],
    queryFn: async () => {
      const res = await fetch(
        `/api/billing?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const availableCredits = isAuthenticated
    ? Number(data?.wallet?.available_credits ?? 0)
    : dashboardMetrics.availableCredits;
  const reservedCredits = Number(data?.wallet?.reserved_credits ?? 0);
  const monthlyAllowance = Number(data?.wallet?.monthly_allowance ?? 100);
  const plans = data?.plans ?? [];
  const creditPricing = data?.creditPricing ?? [];
  const ledger = data?.ledger ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Credits & Billing
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Immutable workspace credit ledger, operation pricing, and commercial
          subscription plans.
        </p>
      </div>

      {/* Wallet Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-[12px] text-muted-foreground">
            <span>Available Credits</span>
            <Coins className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-[28px] font-semibold text-foreground tabular-nums">
            {formatNumber(availableCredits)}
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {formatNumber(reservedCredits)} credits reserved in active jobs
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-[12px] text-muted-foreground">
            <span>Current Plan</span>
            <CreditCard className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-[28px] font-semibold capitalize text-foreground">
            {activeWorkspace.planTier}
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {formatNumber(monthlyAllowance)} monthly included credits
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-[12px] text-muted-foreground">
            <span>Payment Gateway</span>
            <ShieldCheck className="h-4 w-4 text-success" />
          </div>
          <p className="mt-2 text-[18px] font-semibold text-foreground">
            Manual / Configurable
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Configure Stripe or LemonSqueezy keys in .env.local
          </p>
        </div>
      </div>

      {/* Commercial Plans */}
      <div className="space-y-3">
        <h2 className="text-[16px] font-semibold">Subscription Plans</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const isCurrent = activeWorkspace.planTier === plan.slug;
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl border bg-card p-5 ${
                  isCurrent ? "border-primary ring-1 ring-primary/20" : "border-border"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[16px] font-semibold">{plan.name}</h3>
                    {isCurrent && (
                      <span className="rounded-md bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-[26px] font-semibold tabular-nums">
                    ${plan.monthly_price_usd}
                    <span className="text-[13px] font-normal text-muted-foreground">
                      /mo
                    </span>
                  </p>
                  <ul className="mt-4 space-y-2 text-[12px] text-secondary-foreground">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-success" />
                      {formatNumber(plan.included_credits)} monthly credits
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-success" />
                      Up to {plan.website_limit} website projects
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-success" />
                      {plan.team_member_limit} team member(s)
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-success" />
                      {plan.monitoring_frequency} monitoring
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  className="mt-5 h-9 w-full rounded-lg border border-border bg-background text-[13px] font-medium text-foreground hover:bg-muted disabled:opacity-50"
                >
                  {isCurrent ? "Active Plan" : "Request Plan Change"}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Credit Pricing & Ledger */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-5">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[15px] font-semibold">Credit Cost Schedule</h2>
          </div>
          <div className="divide-y divide-divider">
            {creditPricing.map((cp) => (
              <div
                key={cp.operation}
                className="flex items-center justify-between px-4 py-3 text-[13px]"
              >
                <div>
                  <p className="font-medium text-foreground">{cp.label}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {cp.description}
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-border bg-background px-2 py-0.5 text-[12px] font-semibold tabular-nums">
                  {cp.credits_cost} cr
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-7">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-[15px] font-semibold">Credit Ledger</h2>
          </div>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border bg-table-header">
                <tr>
                  <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                    Operation
                  </th>
                  <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                    Type
                  </th>
                  <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                    Amount
                  </th>
                  <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                    Balance
                  </th>
                  <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {ledger.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-[13px] text-muted-foreground"
                    >
                      {isAuthenticated
                        ? "No credit transactions yet."
                        : "Sign in to view your workspace credit ledger."}
                    </td>
                  </tr>
                ) : (
                  ledger.map((tx) => (
                    <tr key={tx.id} className="h-11">
                      <td className="px-4 py-2 text-[13px] font-medium">
                        {tx.operation.replace(/_/g, " ")}
                      </td>
                      <td className="px-4 py-2 text-[12px] capitalize text-muted-foreground">
                        {tx.entry_type}
                      </td>
                      <td className="px-4 py-2 text-right text-[13px] font-medium tabular-nums">
                        {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                      </td>
                      <td className="px-4 py-2 text-right text-[13px] tabular-nums">
                        {formatNumber(tx.balance_after)}
                      </td>
                      <td className="px-4 py-2 text-[12px] text-muted-foreground">
                        {formatShortDate(tx.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
