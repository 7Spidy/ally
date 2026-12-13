import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/supabase/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { verifyPlaySubscription } from "@/lib/googlePlayBilling";

export const dynamic = "force-dynamic";

interface VerifyRequestBody {
  purchaseToken?: unknown;
  productId?: unknown;
}

/**
 * Verifies a Google Play subscription purchase token for the authenticated user
 * and stamps the authoritative plan state via `public.set_subscription`.
 */
export async function POST(request: Request) {
  const supabase = await getServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (error || !uid) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: VerifyRequestBody;
  try {
    body = (await request.json()) as VerifyRequestBody;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const purchaseToken = typeof body.purchaseToken === "string" ? body.purchaseToken.trim() : "";
  const productId = typeof body.productId === "string" ? body.productId.trim() : undefined;
  if (!purchaseToken) {
    return NextResponse.json({ error: "missing_purchase_token" }, { status: 400 });
  }

  try {
    const verified = await verifyPlaySubscription(purchaseToken, productId);
    const admin = getAdminClient();
    const { data: rpcData, error: rpcError } = await admin.rpc("set_subscription", {
      p_user_id: uid,
      p_plan: verified.plan,
      p_status: verified.status,
      p_expires_at: verified.expiresAt,
      p_purchase_token: verified.purchaseToken,
      p_product_id: verified.productId,
    });
    if (rpcError) {
      return NextResponse.json({ error: rpcError.message || "set_subscription_failed" }, { status: 500 });
    }
    return NextResponse.json({
      ok: true,
      plan: (rpcData as { plan?: string } | null)?.plan ?? verified.plan,
      status: verified.status,
      expiresAt: verified.expiresAt,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "verification_failed";
    const status = msg.startsWith("unknown_product_") ? 400 : 502;
    return NextResponse.json({ error: msg }, { status });
  }
}
