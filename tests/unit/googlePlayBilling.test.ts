import { describe, expect, it } from "vitest";
import { mapPlaySubscriptionState, planForProductId } from "@/lib/googlePlayBilling";

describe("planForProductId", () => {
  it("maps Play productIds to internal plan ids", () => {
    expect(planForProductId("ally_pro")).toBe("pro");
    expect(planForProductId("ally_max")).toBe("max");
    expect(planForProductId("ally_ultra")).toBe("ultra");
    expect(planForProductId("unknown_sku")).toBeNull();
    expect(planForProductId(null)).toBeNull();
  });
});

describe("mapPlaySubscriptionState", () => {
  it("maps active and grace period states to active", () => {
    expect(mapPlaySubscriptionState("SUBSCRIPTION_STATE_ACTIVE", null)).toBe("active");
    expect(mapPlaySubscriptionState("SUBSCRIPTION_STATE_IN_GRACE_PERIOD", null)).toBe("active");
    expect(mapPlaySubscriptionState("SUBSCRIPTION_STATE_ON_HOLD", null)).toBe("active");
  });

  it("maps canceled with future expiry to cancelled, and past expiry to expired", () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const past = new Date(Date.now() - 86_400_000).toISOString();
    expect(mapPlaySubscriptionState("SUBSCRIPTION_STATE_CANCELED", future)).toBe("cancelled");
    expect(mapPlaySubscriptionState("SUBSCRIPTION_STATE_CANCELED", past)).toBe("expired");
    expect(mapPlaySubscriptionState("SUBSCRIPTION_STATE_CANCELED", null)).toBe("expired");
  });

  it("maps expired and unknown states to expired", () => {
    expect(mapPlaySubscriptionState("SUBSCRIPTION_STATE_EXPIRED", null)).toBe("expired");
    expect(mapPlaySubscriptionState(undefined, null)).toBe("expired");
  });
});
