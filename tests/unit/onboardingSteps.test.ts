import { describe, expect, it } from "vitest";
import { ORDER, STAGES, backTargetFor, stageFill } from "../../app/onboarding/_lib/steps";

describe("onboarding order (CUG, Dec 2026)", () => {
  it("asks the birthday straight after consent, then city, gender, name, then the questions", () => {
    expect(ORDER.slice(0, 6)).toEqual(["consent", "birthday", "location", "gender", "name", "questions/disclosure"]);
  });
  it("steps back one screen at a time", () => {
    expect(backTargetFor("birthday")).toBe("/onboarding/consent");
    expect(backTargetFor("location")).toBe("/onboarding/birthday");
    expect(backTargetFor("name")).toBe("/onboarding/gender");
    expect(backTargetFor("questions/disclosure")).toBe("/onboarding/name");
    expect(backTargetFor("consent")).toBeNull();
  });
});

describe("stageFill: the three-part progress bar", () => {
  it("shows no bar on consent or reveal", () => {
    expect(stageFill("consent")).toBeNull();
    expect(stageFill("reveal")).toBeNull();
  });
  it("fills the first part through the basics", () => {
    expect(stageFill("birthday")).toEqual([0.25, 0, 0]);
    expect(stageFill("name")).toEqual([1, 0, 0]);
  });
  it("fills the second part through the questions; the tiebreak counts as the last one", () => {
    expect(stageFill("questions/disclosure")?.[0]).toBe(1);
    expect(stageFill("questions/interests")).toEqual([1, 1, 0]);
    expect(stageFill("questions/tiebreak")).toEqual([1, 1, 0]);
  });
  it("fills the third part through meeting them", () => {
    expect(stageFill("proposal")).toEqual([1, 1, 1]);
  });
  it("covers every screen except consent and reveal", () => {
    const covered = new Set(STAGES.flat());
    expect(ORDER.filter((s) => !covered.has(s))).toEqual(["consent", "reveal"]);
  });
});
