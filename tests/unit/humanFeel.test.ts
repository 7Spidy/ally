import { describe, expect, it } from "vitest";
import { inventedSpecifics, lintReply, META_QUIP, repeatedScene } from "@/lib/llm/lint";
import { compile, hardMoment, ownLifeLines, type CompileCtx, type CompileTurn } from "@/lib/llm/compile";
import { emojiHeavy } from "@/lib/emoji";
import * as heart from "@/lib/heart";
import { F01 } from "@/personas/persona";

const reply = (...texts: string[]) => ({ bubbles: texts.map((text) => ({ text, effect: null })) });
const t = (id: number, who: "me" | "them", text: string, safety = false): CompileTurn => ({ id, who, text, ...(safety ? { safety } : {}) });

describe("(g) repeated scene from her own life", () => {
  const herRecent = ["the geyser in my flat died again this morning"];
  it("flags a scene word she already used when the user never brought it up", () => {
    expect(repeatedScene(["ugh my geyser is still dead"], herRecent, "how was your day")).toEqual(["geyser"]);
    expect(lintReply(reply("ugh my geyser is still dead"), "how was your day", { herRecent })).toContain("g");
  });
  it("lets it through when the user asked about it", () => {
    expect(lintReply(reply("my geyser is fixed now"), "did the geyser get fixed?", { herRecent })).not.toContain("g");
  });
  it("ignores common words and lines that are not about her", () => {
    expect(repeatedScene(["really thinking about you"], ["really thinking about work"], "hi")).toEqual([]);
    expect(repeatedScene(["the geyser story is funny"], herRecent, "hi")).toEqual([]);
  });
});

describe("(h) meta remarks on a short message", () => {
  it("catches the quips seen in live tests", () => {
    for (const s of ["hmm is not a word", "ok is doing a lot of work there", "nm is doing a lot of quiet work there", "i'm going to read that as a yes", "i'll take that as deep agreement", "very committal of you", "one-word answers again"]) expect(META_QUIP.test(s), s).toBe(true);
    expect(lintReply(reply("'ok' is doing so much work"), "ok")).toContain("h");
  });
  it("leaves ordinary replies alone", () => {
    for (const s of ["ok then, tell me about lunch", "that is not a bad plan", "you did a lot of work today"]) expect(META_QUIP.test(s), s).toBe(false);
  });
});

describe("(i) invented specifics", () => {
  it("flags a medicine or duration the user never said", () => {
    expect(inventedSpecifics(["did the vet give him doxy for two weeks?"], "bruno is sick")).toEqual(["two weeks", "doxy"]);
    expect(lintReply(reply("you've been at it for years"), "work again")).toContain("i");
  });
  it("accepts what the user said, here or earlier", () => {
    expect(inventedSpecifics(["two weeks of doxy is a lot"], "vet said two weeks of doxy")).toEqual([]);
    expect(lintReply(reply("three days already?"), "still sick", { userRecent: "fever for three days" })).not.toContain("i");
  });
});

describe("ownLifeLines", () => {
  it("returns her first-person lines, newest first, at most five, skipping safety bubbles", () => {
    const h = [t(1, "me", "hi"), t(2, "them", "my chai went cold"), t(3, "them", "how was work?"), t(4, "them", "i'm on the balcony", true), ...Array.from({ length: 6 }, (_, i) => t(5 + i, "them", `i walked ${i}`))];
    expect(ownLifeLines(h)).toEqual(["i walked 5", "i walked 4", "i walked 3", "i walked 2", "i walked 1"]);
    expect(ownLifeLines(h.slice(0, 4))).toEqual(["my chai went cold"]);
  });
  it("cuts long lines at 90 characters", () => {
    expect(ownLifeLines([t(1, "them", "i " + "a".repeat(120))])[0]).toHaveLength(91);
  });
});

describe("hardMoment", () => {
  it("is true when one of the user's last two messages is hard", () => {
    expect(hardMoment([t(1, "me", "bruno is sick, at the vet"), t(2, "them", "oh no"), t(3, "me", "yeah")])).toBe(true);
    expect(hardMoment([t(1, "me", "bahut tension hai yaar")])).toBe(true);
  });
  it("is false for ordinary chat and for older messages", () => {
    expect(hardMoment([t(1, "me", "ill think about it")])).toBe(false);
    expect(hardMoment([t(1, "me", "i got fired"), t(2, "me", "anyway"), t(3, "me", "lunch was good"), t(4, "me", "ok"), t(5, "me", "nm")])).toBe(false);
    expect(hardMoment([t(1, "me", "i got fired"), t(2, "me", "anyway"), t(3, "me", "lunch was good")])).toBe(true);
  });
});

describe("emojiHeavy", () => {
  it("is true when the last reply carried an emoji", () => {
    expect(emojiHeavy([t(1, "them", "hey"), t(2, "me", "hi"), t(3, "them", "lol 😄"), t(4, "them", "anyway")])).toBe(true);
    expect(emojiHeavy([t(1, "them", "hey 😊"), t(2, "me", "hi"), t(3, "them", "lol")])).toBe(false);
    expect(emojiHeavy([])).toBe(false);
  });
  it("stops at a safety reply", () => {
    expect(emojiHeavy([t(1, "them", "hey 😊"), t(2, "me", "hi"), t(3, "them", "i'm here 🙂", true)])).toBe(false);
  });
});

describe("compile: already said and hard moments", () => {
  const NOW = Date.UTC(2026, 4, 12, 4, 30);
  const H = heart.now({ id: "c_x", createdAt: NOW - 40 * 86400000 }, NOW, F01);
  const ctx = (history: CompileTurn[], over: Partial<CompileCtx> = {}): CompileCtx => ({
    level: 3, mode: "reply", userName: "Riya", heart: H, milestone: null, facts: [], weekSummaries: [], daySummaries: [], history, coolOff: false, safetyMode: false, lowEffort: false, persona: F01, ...over,
  });
  it("lists her recent own-life lines in volatile, never in system", () => {
    const c = compile(ctx([t(1, "me", "hi"), t(2, "them", "my geyser died again"), t(3, "me", "lol")]));
    expect(c.volatile).toContain("ALREADY SAID ABOUT YOUR OWN LIFE");
    expect(c.volatile).toContain("my geyser died again");
    expect(c.system).not.toContain("ALREADY SAID");
  });
  it("leaves the section out when she has said nothing about herself, and in opener mode", () => {
    expect(compile(ctx([t(1, "me", "hi")])).volatile).not.toContain("ALREADY SAID");
    expect(compile(ctx([t(1, "them", "my geyser died again")], { mode: "opener" })).volatile).not.toContain("ALREADY SAID");
  });
  it("adds the hard-moment modifier when the user shares something hard", () => {
    const soft = compile(ctx([t(1, "me", "lunch was good")])).volatile;
    const hard = compile(ctx([t(1, "me", "my dog is sick, we're at the vet")])).volatile;
    expect(hard.length).toBeGreaterThan(soft.length);
    expect(hard).toContain("They are dealing with something hard right now.");
    expect(soft).not.toContain("dealing with something hard");
  });
});

describe("(j) echoes of her previous reply", () => {
  const prev = "arre, bruno. tick fever is nasty but it's treatable, and dogs come out of it.\nwhat does he do that nobody taught him?";
  it("flags a re-asked question or recycled opening", () => {
    expect(lintReply(reply("what does he do that nobody taught him?"), "he's sleeping", { prevReply: prev })).toContain("j");
    expect(lintReply(reply("arre, bruno. tick fever is nasty but it's treatable", "the vet sounds good"), "vet said 5 days", { prevReply: prev })).toContain("j");
  });
  it("leaves short shared bits and new lines alone", () => {
    expect(lintReply(reply("arre, bruno.", "did he eat anything today?"), "vet visit done", { prevReply: prev })).not.toContain("j");
  });
});

describe("ownLifeLines never splits an emoji", () => {
  it("cuts long lines by code point, so no lone surrogate reaches the request body", () => {
    const text = "i " + "a".repeat(87) + "😊 and then some more words after it";
    const [line] = ownLifeLines([{ id: 1, who: "them", text }]);
    expect(line).toContain("😊");
    expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(line)).toBe(false);
  });
});
