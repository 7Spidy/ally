import { createSign } from "node:crypto";
import { PLAN_CONFIG, type PlanId } from "@/lib/config";

export const ANDROID_PACKAGE_NAME = "in.redream.ally";

export type PlaySubscriptionStatus = "active" | "cancelled" | "expired";

export interface VerifiedPlaySubscription {
  plan: PlanId;
  status: PlaySubscriptionStatus;
  expiresAt: string | null;
  productId: string;
  purchaseToken: string;
  acknowledgementState: string | null;
  obfuscatedExternalAccountId: string | null;
}

interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

interface PlayLineItem {
  productId?: string;
  expiryTime?: string;
  autoRenewingPlan?: { autoRenewEnabled?: boolean };
}

interface PlaySubscriptionV2Response {
  subscriptionState?: string;
  acknowledgementState?: string;
  externalAccountIdentifiers?: {
    obfuscatedExternalAccountId?: string;
  };
  lineItems?: PlayLineItem[];
}

const PRODUCT_TO_PLAN: Record<string, PlanId> = Object.fromEntries(
  (Object.keys(PLAN_CONFIG.tiers) as PlanId[]).map((id) => [PLAN_CONFIG.tiers[id].productId, id])
);

export function planForProductId(productId: string | null | undefined): PlanId | null {
  if (!productId) return null;
  return PRODUCT_TO_PLAN[productId] ?? null;
}

/**
 * Maps Google Play's `subscriptionState` to the three states stored in
 * `public.subscriptions.status`: `active` | `cancelled` | `expired`.
 */
export function mapPlaySubscriptionState(state: string | undefined, expiresAt: string | null): PlaySubscriptionStatus {
  switch (state) {
    case "SUBSCRIPTION_STATE_ACTIVE":
    case "SUBSCRIPTION_STATE_IN_GRACE_PERIOD":
    case "SUBSCRIPTION_STATE_ON_HOLD":
    case "SUBSCRIPTION_STATE_PAUSED":
      return "active";
    case "SUBSCRIPTION_STATE_CANCELED": {
      if (expiresAt && Date.parse(expiresAt) > Date.now()) return "cancelled";
      return "expired";
    }
    case "SUBSCRIPTION_STATE_EXPIRED":
    case "SUBSCRIPTION_STATE_PENDING":
    default:
      return "expired";
  }
}

function readServiceAccount(): ServiceAccountCreds {
  const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("missing_google_play_service_account");
  const parsed = JSON.parse(raw) as Partial<ServiceAccountCreds>;
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error("invalid_google_play_service_account");
  }
  return {
    client_email: parsed.client_email,
    private_key: parsed.private_key.replace(/\\n/g, "\n"),
    token_uri: parsed.token_uri || "https://oauth2.googleapis.com/token",
  };
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

async function getGoogleAccessToken(): Promise<string> {
  const creds = readServiceAccount();
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/androidpublisher",
      aud: creds.token_uri,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  const signature = signer.sign(creds.private_key, "base64url");
  const assertion = `${signingInput}.${signature}`;

  const res = await fetch(creds.token_uri!, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!res.ok) {
    throw new Error(`google_oauth_failed_${res.status}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("google_oauth_no_token");
  return data.access_token;
}

/**
 * Fetches authoritative subscription state from Google Play Developer API
 * `purchases.subscriptionsv2.get` and acknowledges unacknowledged purchases.
 */
export async function verifyPlaySubscription(
  purchaseToken: string,
  fallbackProductId?: string
): Promise<VerifiedPlaySubscription> {
  const token = await getGoogleAccessToken();
  const encodedToken = encodeURIComponent(purchaseToken);
  const baseUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${ANDROID_PACKAGE_NAME}`;

  const res = await fetch(`${baseUrl}/purchases/subscriptionsv2/tokens/${encodedToken}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`play_verify_failed_${res.status}`);
  }

  const data = (await res.json()) as PlaySubscriptionV2Response;
  const lineItem = data.lineItems?.[0];
  const productId = lineItem?.productId ?? fallbackProductId ?? "";
  const plan = planForProductId(productId);
  if (!plan) {
    throw new Error(`unknown_product_${productId}`);
  }

  const expiresAt = lineItem?.expiryTime ?? null;
  const status = mapPlaySubscriptionState(data.subscriptionState, expiresAt);

  // Google Play auto-refunds unacknowledged subscriptions after 3 days.
  if (data.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING" && status !== "expired") {
    await fetch(`${baseUrl}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodedToken}:acknowledge`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    }).catch(() => {});
  }

  return {
    plan,
    status,
    expiresAt,
    productId,
    purchaseToken,
    acknowledgementState: data.acknowledgementState ?? null,
    obfuscatedExternalAccountId: data.externalAccountIdentifiers?.obfuscatedExternalAccountId ?? null,
  };
}
