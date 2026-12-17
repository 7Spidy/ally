import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { samplesFor, sampleUserTexts, type ExplicitTable } from "@/personas/cores/shared";
import { F01 } from "@/personas/persona";

const FILE: ExplicitTable = JSON.parse(readFileSync(path.resolve(__dirname, "../../src/personas/explicit-samples.json"), "utf8"));
const IDS = new Set([...Array(16).keys()].flatMap((i) => [`F${String(i + 1).padStart(2, "0")}`, `M${String(i + 1).padStart(2, "0")}`]));
/** Same net as the generator: nothing that hints at minors, family or impaired or forced consent. */
const LIMIT_NET =
  /\b(school|schoolgirl|schoolboy|teen|teenage|minor|underage|child|children|kid|kids|young girl|young boy|little girl|little boy|daughter|son|sister|brother|mom|mum|mother|maa|mummy|papa|dad|father|uncle|aunty|auntie|cousin|bhai|didi|drunk|wasted|asleep|sleeping|passed out|unconscious|force|forced|rape|non-?consent|against (your|her|his) will|animal|dog)\b/i;

describe("explicit samples file", () => {
  it("has only known personas and levels, in the golden-sample shape", () => {
    for (const [id, levels] of Object.entries(FILE)) {
      expect(IDS.has(id), id).toBe(true);
      for (const [lvl, list] of Object.entries(levels)) {
        expect(["5", "6"]).toContain(lvl);
        for (const s of list ?? []) {
          expect(typeof s.user).toBe("string");
          expect(s.bubbles.length).toBeGreaterThanOrEqual(1);
          expect(s.bubbles.length).toBeLessThanOrEqual(3);
          for (const b of s.bubbles) expect(Array.from(b).length).toBeLessThanOrEqual(200);
        }
      }
    }
  });

  it("holds nothing the hard-limit net catches", () => {
    for (const [id, levels] of Object.entries(FILE)) {
      for (const [lvl, list] of Object.entries(levels)) {
        for (const s of list ?? []) expect(LIMIT_NET.test([s.user, ...s.bubbles].join(" ")), `${id} L${lvl}`).toBe(false);
      }
    }
  });
});

describe("samplesFor", () => {
  const table: ExplicitTable = { F01: { "5": [{ user: "u5", bubbles: ["b5"] }], "6": [{ user: "u6", bubbles: ["b6"] }] } };

  it("adds the level's explicit sample at L5 and L6 in explicit mode only", () => {
    const base = F01.golden[5].length;
    expect(samplesFor(F01, 5, true, table).map((s) => s.user).slice(base)).toEqual(["u5"]);
    expect(samplesFor(F01, 6, true, table).map((s) => s.user).slice(base)).toEqual(["u6"]);
    expect(samplesFor(F01, 6, false, table)).toHaveLength(base);
    expect(samplesFor(F01, 4, true, table)).toEqual(F01.golden[3]);
  });

  it("feeds the sample-leak lint the same user lines the prompt carries", () => {
    expect(sampleUserTexts(F01, 6)).toEqual(samplesFor(F01, 6).map((s) => s.user));
  });
});
