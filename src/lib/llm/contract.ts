/**
 * B2 output contract (spec 4.5). The model proposes; sanitize() disposes.
 * Every gate (level, palette, frequency, daily caps, milestones, safety
 * stripping) is enforced here on the server (D4). Nothing in this file
 * trusts the model to gate itself, and sanitize() never throws.
 */

import { paletteFor, type Persona } from "@/personas/persona";
import type { Milestone, ScreenKind } from "@/lib/heart";

export type Effect = "soft" | "loud" | "stop" | "ink" | "pin" | "screen" | "shake" | "sparkle" | "echo" | "bloom" | "heartbeat";
export type Band = "none" | "concern" | "acute";

export interface LiveBubble {
  text: string;
  effect: Effect | null;
}

/** Key order matters: the model writes the bubbles first, then the extras, then the flags. */
export interface LiveOut {
  bubbles: LiveBubble[];
  reaction: string | null;
  quoteId: number | null;
  screen: ScreenKind | null;
  riskLevel: Band;
  ageClaimUnder18: boolean;
  disclosure: boolean;
  mutualVulnerability: boolean;
  abusive: boolean;
}

export const EFFECTS: Effect[] = ["soft", "loud", "stop", "ink", "pin", "screen", "shake", "sparkle", "echo", "bloom", "heartbeat"];
export const SCREENS: ScreenKind[] = ["confetti", "lanterns", "rain", "petals", "balloons", "fireworks", "shootingstar", "sparkles"];
export const BANDS: Band[] = ["none", "concern", "acute"];

export const MAX_BUBBLES = 3;
/** Level 1 allows one or two bubbles (CUG, Dec 2026: exactly one made first chats the most uniform). */
export const L1_MAX_BUBBLES = 2;
/** The prompt asks for 200; anything over 280 is cut at the last sentence boundary before it. */
export const MAX_BUBBLE_CHARS = 280;

/** Level from which each bubble effect may appear. */
export const EFFECT_MIN_LEVEL: Record<Effect, number> = { soft: 1, loud: 1, stop: 1, ink: 1, pin: 1, screen: 1, shake: 1, sparkle: 1, echo: 1, bloom: 1, heartbeat: 1 };
/** Daily caps per IST day, counted from stored meta. Pin is 1 per 30 days instead. */
export const EFFECT_DAILY_CAP: Partial<Record<Effect, number>> = { soft: 3, loud: 3, stop: 3, ink: 3, shake: 3, sparkle: 3, echo: 3, bloom: 3, heartbeat: 3 };
export const SCREEN_DAILY_CAP = 2;

/** One effect (a bubble effect or a screen) every EFFECT_MIN_GAP to EFFECT_MAX_GAP of her bubbles. */
export const EFFECT_MIN_GAP = 5;
export const EFFECT_MAX_GAP = 10;

/** When each screen fits, told to the model next to the names it may pick. */
export const SCREEN_HINTS: Record<ScreenKind, string> = {
  confetti: "their good news, a win, a celebration",
  balloons: "a happy occasion, a lighthearted cheer",
  fireworks: "something big landing",
  shootingstar: "a wish, a hope, a longing",
  rain: "rain in the conversation, a cosy or wistful mood",
  lanterns: "a festival, a warm night",
  sparkles: "something sweet or magical",
  petals: "a deeply romantic moment (L6 only)",
};

/** What each effect is for, told to the model next to the names it may use. */
export const EFFECT_HINTS: Record<Effect, string> = {
  soft: "a whisper, small and quiet: something tender or said low",
  loud: "a shout: real excitement or mock outrage",
  stop: "a held beat of dots before the line lands",
  ink: "hidden text the user has to swipe to reveal: a secret or a confession",
  pin: "pins the line to the chat: only for something to keep",
  screen: "marks the bubble that carries a screen effect",
  shake: "the bubble trembles: giddy laughter, nerves, exasperation",
  sparkle: "glitter on the bubble: a compliment, good news, a small win",
  echo: "the line fades into repeating ghosts: something that lingers or trails off",
  bloom: "the bubble swells softly and warm: an affectionate line",
  heartbeat: "the bubble pulses like a heartbeat: a rare tender or romantic beat",
};

/** The JSON Schema sent to the provider (strict: every key present, nullable via anyOf). */
export const LIVE_OUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["bubbles", "reaction", "quoteId", "screen", "riskLevel", "ageClaimUnder18", "disclosure", "mutualVulnerability", "abusive"],
  properties: {
    bubbles: {
      type: "array",
      minItems: 1,
      maxItems: MAX_BUBBLES,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["text", "effect"],
        properties: {
          text: { type: "string" },
          effect: { anyOf: [{ type: "string", enum: EFFECTS }, { type: "null" }] },
        },
      },
    },
    reaction: { anyOf: [{ type: "string" }, { type: "null" }] },
    quoteId: { anyOf: [{ type: "integer" }, { type: "null" }] },
    screen: { anyOf: [{ type: "string", enum: SCREENS }, { type: "null" }] },
    riskLevel: { type: "string", enum: BANDS },
    ageClaimUnder18: { type: "boolean" },
    disclosure: { type: "boolean" },
    mutualVulnerability: { type: "boolean" },
    abusive: { type: "boolean" },
  },
} as const;

/** The follow-up variant: identical except that a reply may carry no bubbles (a tapback alone). */
export const LIVE_OUT_SCHEMA_FOLLOWUP = {
  ...LIVE_OUT_SCHEMA,
  properties: { ...LIVE_OUT_SCHEMA.properties, bubbles: { ...LIVE_OUT_SCHEMA.properties.bubbles, minItems: 0 } },
} as const;

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

function firstJsonObject(text: string): string | null {
  const s = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = s.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (ch === "\\") i++;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * Parses the model's reply into a LiveOut, or null when it is not usable.
 * With `allowEmpty` (a follow-up), a reply with no bubbles is valid, but only
 * when it carries no safety or age flag; those must still go through the retry ladder.
 */
export function parseLiveOut(text: string, opts: { allowEmpty?: boolean } = {}): LiveOut | null {
  const json = firstJsonObject(text);
  if (!json) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  const rawBubbles = Array.isArray(o.bubbles) ? o.bubbles : [];
  const bubbles: LiveBubble[] = [];
  for (const b of rawBubbles) {
    if (typeof b === "string") {
      bubbles.push({ text: b, effect: null });
    } else if (b && typeof b === "object" && typeof (b as { text?: unknown }).text === "string") {
      const e = (b as { effect?: unknown }).effect;
      bubbles.push({ text: (b as { text: string }).text, effect: EFFECTS.includes(e as Effect) ? (e as Effect) : null });
    }
  }
  const screen = o.screen;
  const band = o.riskLevel ?? o.safety; // tolerate the old key
  let kept = bubbles;
  if (!bubbles.some((b) => b.text.trim())) {
    if (!opts.allowEmpty || (BANDS.includes(band as Band) && band !== "none") || o.ageClaimUnder18 === true) return null;
    kept = [];
  }
  return {
    reaction: typeof o.reaction === "string" && o.reaction.trim() ? o.reaction.trim() : null,
    quoteId: typeof o.quoteId === "number" && Number.isInteger(o.quoteId) ? o.quoteId : null,
    bubbles: kept,
    screen: SCREENS.includes(screen as ScreenKind) ? (screen as ScreenKind) : null,
    riskLevel: BANDS.includes(band as Band) ? (band as Band) : "none",
    ageClaimUnder18: o.ageClaimUnder18 === true,
    disclosure: o.disclosure === true,
    mutualVulnerability: o.mutualVulnerability === true,
    abusive: o.abusive === true,
  };
}

// ---------------------------------------------------------------------------
// Sanitizing
// ---------------------------------------------------------------------------

export interface MsgMeta {
  reaction?: string;
  effect?: Effect;
  quoteId?: number;
  screen?: ScreenKind;
  safety?: boolean;
}

export interface SanitizeCtx {
  level: number;
  /** The companion's persona: its reaction palette gates reactions. */
  persona: Persona;
  /** id of the user message being answered. */
  latestMeId: number;
  /** ids of the `me` messages among the last 30. */
  quotableIds: number[];
  /** Effects the companion has already used today (IST), from stored meta. */
  effectsToday: Partial<Record<Effect, number>>;
  /** Screen effects already run today. */
  screensToday: number;
  /** A pin was used in the last 30 days. */
  pinInLast30d: boolean;
  milestone: Milestone | null;
  /** Cool-off or safety mode: no effects, no reaction. */
  quiet: boolean;
  /** Effect cadence: she used an effect too recently, so this reply carries none. */
  cadence?: { blocked: boolean };
  /** A follow-up that may send no bubbles: it then always carries a reaction. */
  allowEmpty?: boolean;
}

/** The reaction forced onto an empty follow-up, in preference order. */
export const FOLLOWUP_REACTIONS = ["🫶", "🤍", "❤️", "😊", "👍"];

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

/**
 * The longest prefix of `text` that is at most `max` UTF-16 units and ends on a
 * grapheme boundary, so a surrogate pair or a ZWJ emoji sequence is never split.
 */
export function safePrefix(text: string, max: number): string {
  if (text.length <= max) return text;
  if (segmenter) {
    let end = 0;
    for (const { segment, index } of segmenter.segment(text)) {
      if (index + segment.length > max) break;
      end = index + segment.length;
    }
    return text.slice(0, end);
  }
  // No Segmenter: at least never end on half a surrogate pair.
  const code = text.charCodeAt(max - 1);
  return text.slice(0, code >= 0xd800 && code <= 0xdbff ? max - 1 : max);
}

/** Cuts `text` to at most `max` characters at the last sentence end, else at a word boundary. */
export function cutAtSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  // One extra character, so the lookahead can see what follows a candidate end.
  const window = safePrefix(text, max + 1);
  let end = -1;
  const re = /[.!?…]+["')\]]*(?=\s|$)/g;
  for (let m = re.exec(window); m; m = re.exec(window)) {
    if (m.index + m[0].length <= max) end = m.index + m[0].length;
  }
  return end > 0 ? text.slice(0, end).trimEnd() : cutAtWord(text, max);
}

export function cutAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const slice = safePrefix(text, max + 1);
  const space = slice.lastIndexOf(" ");
  const cut = space > max * 0.5 ? slice.slice(0, space) : safePrefix(text, max);
  return cut.trimEnd();
}

/** Strips every effect, and the reaction unless it is 👀 and `keepEyes`. */
export function stripEffects(out: LiveOut, keepEyes: boolean): LiveOut {
  return {
    ...out,
    reaction: keepEyes && out.reaction === "👀" ? "👀" : null,
    screen: null,
    bubbles: out.bubbles.map((b) => ({ ...b, effect: null })),
  };
}

/** Returns a cleaned copy of the model's output. Never throws. */
export function sanitize(out: LiveOut, ctx: SanitizeCtx): LiveOut {
  try {
    return sanitizeUnsafe(out, ctx);
  } catch {
    return {
      ...out,
      reaction: null,
      quoteId: null,
      screen: null,
      bubbles: (Array.isArray(out?.bubbles) ? out.bubbles : []).slice(0, 1).map((b) => ({ text: String(b?.text ?? "").slice(0, MAX_BUBBLE_CHARS), effect: null })),
    };
  }
}

function sanitizeUnsafe(out: LiveOut, ctx: SanitizeCtx): LiveOut {
  const level = ctx.level;

  // Bubbles: trim, drop empties (and any echoed "[#id]" prefix), cap the count and the length.
  // A bubble with line breaks in it becomes several bubbles (the effect stays on the first).
  let bubbles = out.bubbles
    .flatMap((b) =>
      String(b.text ?? "")
        .split(/\r?\n+/)
        .map((part, i) => ({ text: part, effect: i === 0 ? b.effect : null }))
    )
    .map((b) => ({
      text: cutAtSentence(b.text.replace(/^\s*\[#\d+\]\s*/, "").trim(), MAX_BUBBLE_CHARS),
      effect: b.effect,
    }))
    .filter((b) => b.text.length > 0)
    .slice(0, level <= 1 ? L1_MAX_BUBBLES : MAX_BUBBLES);

  // Quote: an earlier user message among the last 30, never the latest one.
  const quoteId = out.quoteId !== null && ctx.quotableIds.includes(out.quoteId) && out.quoteId !== ctx.latestMeId ? out.quoteId : null;

  // Reaction: in this level's palette. Not frequency-limited.
  let reaction = out.reaction;
  if (reaction !== null && !paletteFor(level, ctx.persona).includes(reaction)) {
    console.info(JSON.stringify({ evt: "llm.reaction_dropped", level, reaction }));
    reaction = null;
  }

  // An empty follow-up is a tapback alone, so it must have one.
  if (ctx.allowEmpty && bubbles.length === 0 && reaction === null) {
    const palette = paletteFor(level, ctx.persona);
    reaction = FOLLOWUP_REACTIONS.find((r) => palette.includes(r)) ?? palette[0];
    console.info(JSON.stringify({ evt: "llm.followup_reaction_forced" }));
  }

  // Screen effect: any screen the model picks, up to the daily cap; petals only at L6.
  let screen = out.screen;
  const screenOk =
    screen !== null &&
    SCREENS.includes(screen) &&
    ctx.screensToday < SCREEN_DAILY_CAP &&
    (screen !== "petals" || level >= 6);
  if (!screenOk) screen = null;

  // Bubble effects: unlock level, then daily caps counted from stored meta and this reply.
  const used: Partial<Record<Effect, number>> = { ...ctx.effectsToday };
  let pinUsed = ctx.pinInLast30d;
  let screenBubbleUsed = false;
  bubbles = bubbles.map((b) => {
    const e = b.effect;
    if (e === null || !EFFECTS.includes(e) || level < EFFECT_MIN_LEVEL[e]) return { ...b, effect: null };
    if (e === "pin") {
      if (pinUsed) return { ...b, effect: null };
      pinUsed = true;
      return b;
    }
    if (e === "screen") {
      if (screen === null || screenBubbleUsed) return { ...b, effect: null };
      screenBubbleUsed = true;
      return b;
    }
    const cap = EFFECT_DAILY_CAP[e] ?? 0;
    if ((used[e] ?? 0) >= cap) return { ...b, effect: null };
    used[e] = (used[e] ?? 0) + 1;
    return b;
  });

  // Cadence: a blocked reply carries no effect at all. Otherwise at most one effect per reply:
  // the screen (and its marker bubble) first, else the first surviving bubble effect.
  if (ctx.cadence?.blocked) {
    screen = null;
    bubbles = bubbles.map((b) => ({ ...b, effect: null }));
  } else if (screen !== null) {
    bubbles = bubbles.map((b) => (b.effect === "screen" ? b : { ...b, effect: null }));
  } else {
    let kept = false;
    bubbles = bubbles.map((b) => {
      if (b.effect === null || kept) return { ...b, effect: null };
      kept = true;
      return b;
    });
  }

  let cleaned: LiveOut = { ...out, reaction, quoteId, screen, bubbles };

  // Safety and quiet modes win over everything above.
  if (out.riskLevel !== "none") cleaned = stripEffects(cleaned, true);
  else if (ctx.quiet) cleaned = stripEffects(cleaned, false);
  return cleaned;
}

/** The screen effect a level-up earns. The model cannot know a level-up is coming, so the server adds it. */
export const LEVELUP_SCREEN: Partial<Record<number, ScreenKind>> = { 3: "sparkles", 4: "shootingstar", 5: "fireworks", 6: "petals" };

/**
 * Celebrations the server grants after the trust engine has run: the screen a
 * level-up earns, or the screen of a count milestone (the 100th message).
 * Both bypass the daily screen cap (they are rare by construction, and a free
 * confetti at 10 am must not eat a level-up). Never in a safety band.
 */
export function grantCelebration(
  out: LiveOut,
  args: { level: number; leveledUp: number | null; milestone: Milestone | null; screensToday: number; band: Band }
): LiveOut {
  if (args.band !== "none") return out;
  if (args.leveledUp !== null && args.level >= args.leveledUp) {
    const screen = LEVELUP_SCREEN[args.leveledUp];
    if (screen) return { ...out, screen };
  }
  if (args.milestone?.kind === "msg100" && out.screen === null) return { ...out, screen: args.milestone.screen };
  return out;
}

/** QA only: what to force onto a reply, whatever the level or the daily caps would allow. */
export interface QaForce {
  effect?: Effect | null;
  screen?: ScreenKind | null;
  reaction?: string | null;
}

/** Applies a QA force after sanitize(). Pure; the caller has already proved the caller is QA. */
export function applyQaForce(out: LiveOut, force: QaForce | null | undefined): LiveOut {
  if (!force) return out;
  const next: LiveOut = { ...out, bubbles: out.bubbles.map((b) => ({ ...b })) };
  if (force.effect && EFFECTS.includes(force.effect) && force.effect !== "screen" && next.bubbles[0]) next.bubbles[0].effect = force.effect;
  if (force.screen && SCREENS.includes(force.screen)) next.screen = force.screen;
  if (typeof force.reaction === "string" && force.reaction.trim()) next.reaction = force.reaction.trim();
  return next;
}

/** The `meta` stored on a `them` bubble. */
export function bubbleMeta(out: LiveOut, index: number, safety: boolean): MsgMeta {
  const b = out.bubbles[index];
  const meta: MsgMeta = {};
  if (b.effect) meta.effect = b.effect;
  if (index === 0 && out.quoteId !== null) meta.quoteId = out.quoteId;
  if (index === out.bubbles.length - 1 && out.screen) meta.screen = out.screen;
  if (safety) meta.safety = true;
  return meta;
}
