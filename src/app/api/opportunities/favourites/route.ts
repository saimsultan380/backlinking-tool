import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const toggleSchema = z.object({
  workspaceId: z.string().uuid(),
  opportunityId: z.string().uuid(),
});

export async function POST(request: Request) {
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
    return NextResponse.json(
      { error: "Sign in required to save opportunities" },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { workspaceId, opportunityId } = parsed.data;

  const { data: existing } = await supabase
    .from("opportunity_favourites")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("opportunity_id", opportunityId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("opportunity_favourites")
      .delete()
      .eq("id", existing.id);
    return NextResponse.json({ saved: false });
  }

  const { error } = await supabase.from("opportunity_favourites").insert({
    workspace_id: workspaceId,
    opportunity_id: opportunityId,
    user_id: user.id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ saved: true });
}
