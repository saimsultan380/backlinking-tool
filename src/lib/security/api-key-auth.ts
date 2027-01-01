import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export function generateCustomerApiKey(): {
  rawKey: string;
  keyPrefix: string;
  keyHash: string;
} {
  const random = crypto.randomBytes(24).toString("hex");
  const rawKey = `apx_live_${random}`;
  return {
    rawKey,
    keyPrefix: rawKey.slice(0, 14),
    keyHash: hashApiKey(rawKey),
  };
}

export async function authenticateApiKey(request: Request): Promise<{
  ok: boolean;
  status?: number;
  error?: string;
  workspaceId?: string;
  scopes?: string[];
}> {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return {
      ok: false,
      status: 401,
      error: "Missing Bearer API key in Authorization header.",
    };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return {
      ok: false,
      status: 503,
      error:
        "Server-side API key verification requires SUPABASE_SERVICE_ROLE_KEY in .env.local.",
    };
  }

  const admin = createClient(url, serviceKey);
  const keyHash = hashApiKey(token);

  const { data: keyRow } = await admin
    .from("api_keys")
    .select("id, workspace_id, scopes, revoked_at")
    .eq("key_hash", keyHash)
    .maybeSingle();

  if (!keyRow || keyRow.revoked_at) {
    return { ok: false, status: 401, error: "Invalid or revoked API key." };
  }

  await admin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", keyRow.id);

  return {
    ok: true,
    workspaceId: keyRow.workspace_id as string,
    scopes: (keyRow.scopes as string[]) ?? [],
  };
}
