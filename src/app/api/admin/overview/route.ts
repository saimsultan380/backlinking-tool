import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const updatePriceSchema = z.object({
  operation: z.string().min(1),
  creditsCost: z.number().int().min(0).max(1000),
});

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_super_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_super_admin) {
    return NextResponse.json(
      {
        isSuperAdmin: false,
        error: "Super Admin privileges required.",
      },
      { status: 403 }
    );
  }

  const [plansRes, pricingRes, auditRes, oppCountRes] = await Promise.all([
    supabase.from("subscription_plans").select("*").order("monthly_price_usd"),
    supabase.from("credit_pricing").select("*").order("operation"),
    supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("backlink_opportunities")
      .select("id", { count: "exact", head: true }),
  ]);

  return NextResponse.json({
    isSuperAdmin: true,
    plans: plansRes.data ?? [],
    creditPricing: pricingRes.data ?? [],
    auditLogs: auditRes.data ?? [],
    opportunityCount: oppCountRes.count ?? 0,
  });
}

export async function PATCH(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_super_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_super_admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updatePriceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid price update" }, { status: 400 });
  }

  const { error } = await supabase
    .from("credit_pricing")
    .update({ credits_cost: parsed.data.creditsCost })
    .eq("operation", parsed.data.operation);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "credit_pricing_updated",
    target_type: "credit_pricing",
    target_id: parsed.data.operation,
    details: { credits_cost: parsed.data.creditsCost },
  });

  return NextResponse.json({ updated: true });
}
