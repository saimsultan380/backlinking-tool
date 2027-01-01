import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId") ?? "";

  const [plansRes, pricingRes] = await Promise.all([
    supabase
      .from("subscription_plans")
      .select("*")
      .eq("is_active", true)
      .order("monthly_price_usd", { ascending: true }),
    supabase
      .from("credit_pricing")
      .select("*")
      .order("credits_cost", { ascending: true }),
  ]);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !workspaceId || workspaceId.startsWith("demo-")) {
    return NextResponse.json({
      authenticated: false,
      plans: plansRes.data ?? [],
      creditPricing: pricingRes.data ?? [],
      wallet: null,
      ledger: [],
      subscription: null,
    });
  }

  const [walletRes, ledgerRes, subRes] = await Promise.all([
    supabase
      .from("credit_wallets")
      .select("available_credits, reserved_credits, monthly_allowance")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    supabase
      .from("credit_ledger")
      .select(
        "id, entry_type, amount, balance_after, operation, idempotency_key, created_at"
      )
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("subscriptions")
      .select("id, billing_interval, status, current_period_end, subscription_plans(slug, name, monthly_price_usd)")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
  ]);

  return NextResponse.json({
    authenticated: true,
    plans: plansRes.data ?? [],
    creditPricing: pricingRes.data ?? [],
    wallet: walletRes.data ?? null,
    ledger: ledgerRes.data ?? [],
    subscription: subRes.data ?? null,
  });
}
