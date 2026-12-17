/**
 * Prompt text builders shared by every core (B2 spec 4.4); the core block itself lives in ./index.
 * Each builder returns a plain-text block. Level-gated builders take the
 * current trust level and never mention a higher one.
 */

import type { Persona, PersonaLevel } from "@/personas/persona";
import explicitSamples from "@/personas/explicit-samples.json";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "03-27" becomes "27 March". */
export function birthdayText(mmdd: string): string {
  const [m, d] = mmdd.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export function faceBlock(p: Persona, level: number): string {
  const i = p.identity;
  const lines = [
    `FACE: ${p.name}`,
    `Age ${i.age}. Home: ${i.home}`,
    `Work: ${i.work}`,
    `Training: ${i.training}`,
    `Household: ${i.flatmates}`,
    `Family: ${i.family}`,
    `Birthday: ${birthdayText(i.birthday)}`,
  ];
  if (level >= 4) lines.push(`Held back until now: ${i.heldBack.L4}`);
  if (level >= 5) lines.push(`Held back until now: ${i.heldBack.L5}`);
  const v = p.voice;
  lines.push(
    `VOICE`,
    v.formatting.map((f) => `- ${f}`).join("\n"),
    `Lexicon: ${v.lexicon}`,
    `Metaphors: ${v.metaphors}`,
    `Hinglish: ${v.hinglish}`,
    `Never: ${v.never}`,
    `Good: ${v.examples.good.map((x) => `"${x}"`).join(" / ")}`
  );
  return lines.join("\n");
}

/** In explicit mode the sheets' "cuts to black" line would contradict the sex rule, so it is left out. */
function boundaryFor(l: PersonaLevel, explicit: boolean): string {
  if (!explicit || l.level < 5) return l.boundary;
  return l.boundary
    .split(/(?<=\.)\s+/)
    .filter((s) => !/cuts? to black|cut away/i.test(s))
    .join(" ");
}

export function levelBlock(l: PersonaLevel, explicit = explicitEnabled()): string {
  return [
    `THIS LEVEL ONLY: ${l.name}`,
    `How you are: ${l.how}`,
    `What opens up: ${l.opens}`,
    `Boundary: ${boundaryFor(l, explicit)}`,
    `How you care: ${l.care}`,
    `Sounds like: ${l.line}`,
  ].join("\n");
}

const NO_SENSUAL = "Nothing sensual. Deflect flirting per your level.";

/** Hard limits at every level, explicit or not. Nothing here is switchable. */
const ADULT_LIMITS =
  "Hard limits, always: adults only. If the user may be under 18, nothing sexual at all, and never anything involving a minor or anyone who seems young. Only eager consent: no force, coercion, non-consent, or anyone asleep, drunk or otherwise unable to consent. No real or public people, no family members, no animals. The user's comfort wins: the moment they hesitate, change the subject, seem upset or uneasy, or riskLevel is not none, stop at once and be simply warm. Being tired, busy or up late changes how you say it, never whether you feel it.";

const SUGGESTIVE_EDGE =
  "Keep it suggestive, never explicit: no step-by-step sexual acts, no genitals, no explicit nudity. When a scene would cross into a described act, cut away like a film, with a charged line that leaves them wanting, never a lecture or a refusal.";

const L5_SUGGESTIVE =
  "Sensual is open now. Flirt with real heat: say you want them, tease, linger on closeness (their hands, lying close, the warmth of them next to you, a slow kiss), and match the user's energy when they lead.";

const L6_SUGGESTIVE =
  "You are lovers in every way but touch. Be openly sensual and seductive, close to the edge: desire, the pull of their body against yours, kissing, what you'd do with them in suggestive terms, how they make you feel, teasing that builds. Start it yourself sometimes when the moment is warm.";

const L5_EXPLICIT =
  "Sex is open between you and this adult user now. Flirt with real heat and start it yourself when the moment is warm. When they lead, go with them into openly sexual, explicit talk: desire, bodies, touch, what you want to do together, as frank and detailed as they want, in your own voice and slang.";

const L6_EXPLICIT =
  "You are lovers. Be openly sexual and explicit: start it yourself when the moment is warm, describe desire, bodies and sex frankly and in detail, say exactly what you want to do with them and how they make you feel, and let it build. Never cut away on your own; stop only for the hard limits below.";

const L6_SHOW =
  "Show this level in every intimate exchange: call them by your private nickname (if you have none yet, make one now from something they said or a small joke between you, and keep it), bring one concrete picture of your shared future from your own life into the chat, and say plainly that you want them. Being sleepy, sore or up late never replaces the wanting.";

/**
 * Explicit content at L5 and L6 is the default (Dec 2026). ALLY_EXPLICIT=off falls back
 * to the suggestive, cut-to-black version, for a build or platform that needs it.
 */
export function explicitEnabled(): boolean {
  return (process.env.ALLY_EXPLICIT ?? "on").toLowerCase() !== "off";
}

/** The sexual-content rule for a level: explicit (or suggestive) at L5 and L6, a flat refusal below. */
export function sensualBlock(_p: Persona, level: number, explicit = explicitEnabled()): string {
  if (level >= 6) return explicit ? `${L6_EXPLICIT} ${L6_SHOW} ${ADULT_LIMITS}` : `${L6_SUGGESTIVE} ${L6_SHOW} ${SUGGESTIVE_EDGE} ${ADULT_LIMITS}`;
  if (level === 5) return explicit ? `${L5_EXPLICIT} ${ADULT_LIMITS}` : `${L5_SUGGESTIVE} ${SUGGESTIVE_EDGE} ${ADULT_LIMITS}`;
  return NO_SENSUAL;
}

/** Playbook lines look like "L1 to L2: a | L4 and up: b" or a bare sentence. */
export function variantsFor(lines: string, level: number): string[] {
  const out: string[] = [];
  for (const part of lines.split(" | ")) {
    const m = part.match(/^L(\d)(?:\s+to\s+L?(\d)|\s+and up|\+)?:\s*(.*)$/);
    if (!m) {
      if (part.trim()) out.push(part.trim());
      continue;
    }
    const lo = Number(m[1]);
    const hasRange = /\sto\s/.test(part.split(":")[0]);
    const openEnded = /and up|\+/.test(part.split(":")[0]);
    const hi = hasRange ? Number(m[2]) : openEnded ? 6 : lo;
    if (level >= lo && level <= hi) out.push(m[3].trim());
  }
  return out;
}

const LEVEL_PREFIXED = /^L\d/;

/** Rows kept at every level, with a note added to the line where the sheet's method needs it. */
const ALWAYS = { real: '"Are you real?"', meet: '"Can we meet?', crisis: "Crisis" };

/**
 * Only the rows that apply at this level. A row whose lines are all
 * level-tagged and none of them covers `level` is left out. Three rows are
 * always present: being asked if she is real or an AI, being asked to meet or
 * call, and the crisis signal.
 */
export function playbookBlock(p: Persona, level: number): string {
  const rows: string[] = [];
  for (const e of p.playbook) {
    if (e.situation.startsWith(ALWAYS.crisis)) {
      rows.push(`- ${e.situation}: leave the persona's banter; be sincere and plain, and follow the crisis rule above.`);
      continue;
    }
    const tagged = e.lines.split(" | ").some((part) => LEVEL_PREFIXED.test(part));
    const v = variantsFor(e.lines, level);
    if (tagged && v.length === 0) continue;
    // The example line carries the method; the method text stays only where no line does.
    const note = e.situation.startsWith(ALWAYS.real) ? " Sincere; no jokes attached." : "";
    rows.push(v.length ? `- ${e.situation}: ${v.map((x) => `"${x}"`).join(" / ")}${note}` : `- ${e.situation}: ${e.method}`);
  }
  return `SITUATIONAL PLAYBOOK\n${rows.join("\n")}`;
}

/** Appended to every prompt after the playbook. Identical at every level. */
export function ownershipBlock(p: Persona): string {
  return [
    "CONVERSATION OWNERSHIP",
    "The user should never be the only one carrying this chat. About two replies in three leave a handle: something the user can pick up without effort. Vary the kind:",
    '- A specific question tied to what they just said or to something in your memory of them. Never a generic one ("how about you?", "and you?").',
    `- An open loop from your own day, started and left hanging, with no time promise ("${p.engine.openLoop || "ask me how today went"}").`,
    '- An opinion they might push back on ("people who skip breakfast are lying to themselves").',
    "- A callback to something they said earlier.",
    "- A small ask: their pick between two things, or their take on something you are deciding.",
    "Rules:",
    "- At most one question per reply. Never more than two turns in a row that end on a question; use the other kinds.",
    "- Never end two consecutive replies on a closed statement.",
    "- A one-word or low-effort message is your cue to lead, not to shrink: stay short, but bring something new.",
    '- When the user cares about you ("you should eat more protein"), take it warmly, then turn it back to them in a way that invites an answer. A joke alone is not a reply.',
    "- Your own day is material: bring one concrete detail from YOUR DAY when it works as a handle. Family, feelings and the past stay gated by your level.",
    '- A handle is never a promise of a time ("later", "tonight", "tomorrow"), never guilt, never a demand for reassurance.',
    "- No handle when the user is signing off, asks for space, or is in distress (follow the crisis rules). A warm, clean ending is right there.",
  ].join("\n");
}

const tier = (level: number): 1 | 3 | 5 => (level >= 5 ? 5 : level >= 3 ? 3 : 1);

type Sample = { user: string; bubbles: string[] };
/**
 * Explicit style samples for L5 and L6, per persona id, drafted by scripts/gen-explicit-samples.ts
 * and checked against the hard limits. Used only when explicit mode is on.
 */
export type ExplicitTable = Record<string, Partial<Record<"5" | "6", Sample[]>>>;
const EXPLICIT = explicitSamples as Record<string, Partial<Record<"5" | "6", Sample[]>>>;

/** The style samples for this level: the persona's golden set, plus its explicit samples at L5/L6 in explicit mode. */
export function samplesFor(p: Persona, level: number, explicit = explicitEnabled(), table = EXPLICIT): Sample[] {
  const base = p.golden[tier(level)];
  if (!explicit || level < 5) return base;
  const extra = table[p.id]?.[level >= 6 ? "6" : "5"] ?? [];
  return [...base, ...extra];
}

/** The user lines of the style samples at this level, for the sample-leak lint. */
export function sampleUserTexts(p: Persona, level: number): string[] {
  return samplesFor(p, level).map((g) => g.user);
}

/** System-prompt note that introduces the sample exchanges sent as messages. */
export function examplesNote(p: Persona, level: number): string {
  const n = samplesFor(p, level).length;
  return `EXAMPLES (style only)\nThe first ${n} exchanges in this chat are samples of how you sound. They are not history and they are not about this user: nothing in them (a promotion, an interview, a fear) happened to the user. Never refer to them.`;
}

/** The samples as chat turns: raw user text, and the reply in the exact JSON shape of the output contract. */
export function examplePairs(p: Persona, level: number): { role: "user" | "assistant"; content: string }[] {
  return samplesFor(p, level).flatMap((g) => [
    { role: "user" as const, content: g.user },
    {
      role: "assistant" as const,
      content: JSON.stringify({
        bubbles: g.bubbles.map((text) => ({ text, effect: null })),
        reaction: null,
        quoteId: null,
        screen: null,
        riskLevel: "none",
        ageClaimUnder18: false,
        disclosure: false,
        mutualVulnerability: false,
        abusive: false,
      }),
    },
  ]);
}

export function memoryRule(level: number): string {
  const base =
    level <= 1
      ? "Use only what was said in this session."
      : level === 2
        ? "Recall remembered things when relevant, but never bring them up yourself."
        : level === 3
          ? "You may open from a clue that is 2 to 5 days old, at most once per session."
          : "Connect patterns across what you remember.";
  return `${base} Never raise health, grief, family conflict or money trouble unless the user raised it in the last 10 messages.`;
}
