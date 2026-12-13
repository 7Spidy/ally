import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { verifyPlaySubscription } from "@/lib/googlePlayBilling";

export const dynamic = "force-dynamic";

interface PubSubPushBody {
  message?: {
    data?: string;
    messageId?: string;
  };
}

interface DeveloperNotification {
  packageName?: string;
  testNotification?: { version?: string };
  subscriptionNotification?: {
    version?: string;
    notificationType?: number;
    purchaseToken?: string;
    subscriptionId?: string;
  };
}

function safeEqual(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && timingSafeEqual(a, b);
}

function isAuthorized(request: Request): boolean {
  const secret = process.env.GOOGLE_PLAY_RTDN_SECRET;
  if (!secret) return false;
  const urlToken = new URL(request.url).searchParams.get("token") ?? "";
  if (urlToken && safeEqual(urlToken, secret)) return true;
  const authHeader = request.headers.get("authorization") ?? "";
  return safeEqual(authHeader, `Bearer ${secret}`);
}

/**
 * Google Play Real-Time Developer Notifications (RTDN) webhook via Cloud Pub/Sub push.
 * Configure the Pub/Sub push endpoint as:
 *   https://ally.redream.in/api/billing/rtdn?token=<GOOGLE_PLAY_RTDN_SECRET>
 */
export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let pushBody: PubSubPushBody;
  try {
    pushBody = (await request.json()) as PubSubPushBody;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const encoded = pushBody.message?.data;
  if (!encoded) {
    return NextResponse.json({ ok: true, ignored: "no_data" });
  }

  let notification: DeveloperNotification;
  try {
    const decoded = Buffer.from(encoded, "base64").toString("utf8");
    notification = JSON.parse(decoded) as DeveloperNotification;
  } catch {
    return NextResponse.json({ error: "invalid_pubsub_payload" }, { status: 400 });
  }

  if (notification.testNotification) {
    return NextResponse.json({ ok: true, test: true });
  }

  const sub = notification.subscriptionNotification;
  if (!sub?.purchaseToken) {
    return NextResponse.json({ ok: true, ignored: "not_subscription" });
  }

  try {
    const verified = await verifyPlaySubscription(sub.purchaseToken, sub.subscriptionId);
    const admin = getAdminClient();

    // Resolve user_id from existing subscription row or obfuscatedExternalAccountId.
    const { data: existing } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("purchase_token", sub.purchaseToken)
      .maybeSingle();

    const userId = (existing as { user_id?: string } | null)?.user_id ?? verified.obfuscatedExternalAccountId;
    if (!userId) {
      // Purchase hasn't been linked by /api/billing/verify yet; return 200 so Pub/Sub doesn't infinite-retry.
      return NextResponse.json({ ok: true, ignored: "user_not_linked" });
    }

    const { error: rpcError } = await admin.rpc("set_subscription", {
      p_user_id: userId,
      p_plan: verified.plan,
      p_status: verified.status,
      p_expires_at: verified.expiresAt,
      p_purchase_token: verified.purchaseToken,
      p_product_id: verified.productId,
    });
    if (rpcError) {
      return NextResponse.json({ error: rpcError.message || "set_subscription_failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, plan: verified.plan, status: verified.status });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "rtdn_failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
