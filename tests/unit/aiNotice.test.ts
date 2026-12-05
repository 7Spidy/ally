import { describe, expect, it } from "vitest";
import { AI_NOTICE_EVERY_MS, aiNoticeDue } from "@/lib/aiNotice";

describe("aiNoticeDue (NY/CA: AI reminder at session start and every 3 hours)", () => {
  const t = 1_800_000_000_000;
  it("is due the first time", () => expect(aiNoticeDue(null, t)).toBe(true));
  it("is not due inside 3 hours", () => expect(aiNoticeDue(t, t + AI_NOTICE_EVERY_MS - 1)).toBe(false));
  it("is due at 3 hours", () => expect(aiNoticeDue(t, t + AI_NOTICE_EVERY_MS)).toBe(true));
  it("treats a corrupt stored value as due", () => expect(aiNoticeDue(Number.NaN, t)).toBe(true));
  it("is exactly three hours", () => expect(AI_NOTICE_EVERY_MS).toBe(10_800_000));
});
