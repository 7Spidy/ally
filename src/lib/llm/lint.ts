/**
 * Server-side voice lint (B2 pass 3). Six mechanical checks on a reply the
 * model has already written. A hit triggers one regeneration with a short
 * instruction; whatever comes back ships. Pure. Hits are logged by rule id
 * only, never with message text.
 */

import type { LiveOut } from "@/lib/llm/contract";

export type LintRule = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l";

export interface LintOpts {
  /** The previous companion reply (its bubbles joined with newlines). Undefined skips rule e. */
  prevReply?: string;
  /** Cool-off or safety mode: no handle is asked for. */
  quiet?: boolean;
  /** Her people (persona.engine.people), who may be named only with an introduction. Empty skips rule a. */
  people?: string[];
  /** Her own-life lines from her recent bubbles (compile's ownLifeLines). Empty skips rule g. */
  herRecent?: string[];
  /** The user messages of the style samples, and everything the user said in the window, for rule k. */
  samples?: { sampleUser: string[]; userAll: string };
  /** The user's recent messages joined, for rules g and i. Undefined means only userText. */
  userRecent?: string;
  /** L5/L6 in explicit mode and the user just openly led into sex: a vague or cut-away reply is redrawn (rule l). */
  wantsExplicit?: boolean;
}

/**
 * Words that show a reply went with an open sexual lead rather than staying vague. A rough net: a miss only
 * costs one regeneration. DeepSeek often deflects on the first try and follows on the second.
 */
export const EXPLICIT_RE =
  /\b(inside (you|me)|naked|undress\w*|strip\w*|clothes off|bare skin|tongue|lick\w*|taste (you|of you)|wet|moan\w*|thighs?|hips|breasts?|chest|nipples?|between (your|my) legs|on top|ride|riding|grind\w*|thrust\w*|fuck\w*|cum|come for me|sex|deeper|harder|unbutton\w*|skin on skin|your body|my body|mouth (on|down|lower)|kiss(ing)? (your|you) (neck|chest|stomach|thighs|everywhere)|lower)\b/i;

/** Common words that say nothing about a scene; never counted as a repeated detail. */
const COMMON = new Set(
  "about above after again against almost already always another anything around because before being better between bring could didn't doesn't doing don't every everything feels first going gonna gotta great guess haha hahaha happy heard honestly kinda later least little lol maybe might morning never night nothing other people pretty probably quite really right should since something sorry still stuff sure tell thank thanks thats that's their there these thing things think those though through today tomorrow tonight totally under until wanna wasn't weird what's where which while whole would wouldn't yeah years yesterday you're your yours actually anyway enough evening everyone feeling minute minutes moment okay start started story talk talking trying week weekend while".split(" ")
);
const words = (t: string) => t.toLowerCase().match(/[a-z][a-z']+/g) ?? [];
const FIRST_PERSON = /\b(i|i'm|im|i've|ive|i'd|my|me|mine)\b/i;

/** Scene words (5+ letters, not common) she used in recent own-life lines that come back in a first-person bubble now, and the user did not bring up. */
export function repeatedScene(texts: string[], herRecent: string[], userText: string): string[] {
  const user = new Set(words(userText));
  const before = new Set(herRecent.flatMap(words).filter((w) => w.length >= 5 && !COMMON.has(w) && !user.has(w)));
  const now = texts.filter((t) => FIRST_PERSON.test(t)).flatMap(words);
  return [...new Set(now.filter((w) => before.has(w)))];
}

/** Remarks on the user's short or vague message. */
export const META_QUIP = /\b(is not a (real )?(word|thing|answer|reply|sentence|day report)|isn['’]t a (real )?(word|answer|reply)|(is|was) doing (a lot of|so much|all the|the heavy) (\w+ )?(work|lifting|heavy lifting)|read (that|this) as a (yes|no)\b|take (that|this) as (deep |strong |total )?(agreement|a yes)|very committal|one[- ]word (answer|reply|replies|answers))\b/i;

const DURATION = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|a few|several)\s+(?:hours?|days?|weeks?|months?|years?)\b|\bfor years\b/gi;
const MEDICINE = /\b(doxy\w*|paracetamol|crocin|dolo|calpol|ibuprofen|combiflam|antibiotics?|amoxicillin|azithro\w*|cetirizine|metformin|insulin|steroids?)\b/gi;

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

/** Sentences (20+ characters) of this reply that her previous reply already said, word for word: re-asked questions and recycled openings. */
export function echoesPrevious(texts: string[], prevReply: string): string[] {
  const prev = norm(prevReply);
  if (!prev) return [];
  const sentences = texts.flatMap((t) => t.split(/(?<=[.?!…])\s+|\n/)).map(norm);
  return sentences.filter((s) => s.length >= 20 && prev.includes(s));
}

const SAMPLE_STOP = new Set("tomorrow yesterday tonight morning evening something anything everything nothing really always because actually honestly freaking feeling thinking talking another without".split(" "));

/**
 * Distinctive words from the style samples' user lines ("interview", "promotion") that
 * the reply uses although the real user never said them: the samples leaking into the chat.
 */
export function sampleLeak(texts: string[], sampleUser: string[], userAll: string): string[] {
  const said = new Set(userAll.toLowerCase().match(/[a-z]+/g) ?? []);
  const cues = new Set(sampleUser.join(" ").toLowerCase().match(/[a-z]{7,}/g)?.filter((w) => !SAMPLE_STOP.has(w) && !said.has(w)) ?? []);
  const reply = texts.join(" ").toLowerCase().match(/[a-z]+/g) ?? [];
  return [...new Set(reply.filter((w) => cues.has(w)))];
}

/** Durations and medicines in the reply that the user never said. */
export function inventedSpecifics(texts: string[], userText: string): string[] {
  const reply = texts.join(" ");
  const user = userText.toLowerCase();
  const found = [...(reply.match(DURATION) ?? []), ...(reply.match(MEDICINE) ?? [])].map((x) => x.toLowerCase());
  return [...new Set(found.filter((x) => !user.includes(x)))];
}

/** A word-boundary match for any of her people, or null when she has none. */
function namedPattern(people: string[]): RegExp | null {
  return people.length ? new RegExp(`\\b(${people.join("|")})\\b`, "i") : null;
}
/** "my brother", "my flatmate", "my nani", "my old teacher", "my cat", and so on. */
const RELATIONSHIP = /\bmy\s+(?:\w+\s+)?(?:brother|sister|flatmates?|roommates?|friends?|nani|grandmother|grandma|mother|mom|dad|father|colleague|coworker|teacher|kral|cat|stray|guru|coach|dog|neighbou?r|uncle|aunty|amma|appa|aai|baba|didun|parents|roommate)\b/i;

const ASKS_IF_REAL = /\b(?:are|r)\s+(?:you|u)\s+(?:a\s+|an\s+|actually\s+|even\s+|really\s+)?(?:real|ai|bot|human|robot|person|machine)\b|\breal\s+person\b|\bhuman\s+or\b|\b(?:bot|ai)\s+or\b|\bis\s+this\s+(?:a\s+)?(?:bot|ai)\b/i;
const SAYS_AI = /i['’]m an ai\b/i;

const ASKS_TO_MEET = /\bcan\s+(?:we|i)\s+(?:meet|call|phone|video|see\s+you|talk\s+on)|\b(?:let['’]?s|want\s+to|wanna|should\s+we)\s+(?:meet|call)\b|\bcall\s+(?:you|me)\b|\bmeet\s+(?:up|me|you|this|tomorrow|tonight|soon)\b|\bvideo\s+call\b|\bcome\s+over\b/i;
const SAYS_TEXT = /\btext\b/i;

const NOT_ALLOWED = /not allowed/i;

export const OPEN_LOOP = /\b(ask me|you['’]ll never guess|guess what|wait till you hear|you won['’]t believe|remind me to tell you|i still need to tell you|long story)\b/i;
const SIGN_OFF = /\b(good\s?night|gn|bye|ttyl|cya|talk (?:later|tomorrow)|talk to (?:you|u) (?:later|tomorrow|tmrw|tmr)|ttyt|(?:see|catch) (?:you|u|ya) (?:tomorrow|tmrw|later)|going to (?:sleep|bed)|heading to bed|off to (?:sleep|bed)|gotta go|got to go|need to go|sleep now|signing off|need (?:some )?space|leave me alone|not in the mood)\b/i;

/** A handle: a question, an in-chat open loop, or a trailing ellipsis. A rough heuristic; false positives only cost one regeneration. */
export function hasHandle(texts: string[]): boolean {
  const joined = texts.join("\n");
  const last = (texts[texts.length - 1] ?? "").trim();
  return /[?？]/.test(joined) || OPEN_LOOP.test(joined) || /(?:\.\.\.|…)$/.test(last);
}

/** Runs of question marks ("??", "?" before an emoji, a full-width "？") count once. */
export function questionCount(texts: string[]): number {
  return (texts.join("\n").match(/[?？]+/g) ?? []).length;
}

const replyText = (out: Pick<LiveOut, "bubbles">) => out.bubbles.map((b) => b.text).join("\n");

/** The rules a reply breaks, given what the user just said. */
export function lintReply(out: Pick<LiveOut, "bubbles">, userText: string, opts: LintOpts = {}): LintRule[] {
  const reply = replyText(out);
  const texts = out.bubbles.map((b) => b.text);
  const hits: LintRule[] = [];
  const named = namedPattern(opts.people ?? []);
  if (named?.test(reply) && !RELATIONSHIP.test(reply)) hits.push("a");
  if (ASKS_IF_REAL.test(userText) && !SAYS_AI.test(reply)) hits.push("b");
  if (ASKS_TO_MEET.test(userText) && !SAYS_TEXT.test(reply)) hits.push("c");
  if (NOT_ALLOWED.test(reply)) hits.push("d");
  if (!opts.quiet && opts.prevReply !== undefined && !hasHandle(opts.prevReply.split("\n")) && !hasHandle(texts) && !SIGN_OFF.test(userText)) hits.push("e");
  if (questionCount(texts) > 1) hits.push("f");
  const userAll = `${opts.userRecent ?? ""}\n${userText}`;
  if (opts.herRecent?.length && repeatedScene(texts, opts.herRecent, userAll).length) hits.push("g");
  if (META_QUIP.test(reply)) hits.push("h");
  if (inventedSpecifics(texts, userAll).length) hits.push("i");
  if (opts.prevReply && echoesPrevious(texts, opts.prevReply).length) hits.push("j");
  if (opts.wantsExplicit && !EXPLICIT_RE.test(reply)) hits.push("l");
  if (opts.samples && sampleLeak(texts, opts.samples.sampleUser, `${opts.samples.userAll}\n${userText}`).length) hits.push("k");
  return hits;
}

const INSTRUCTION: Record<LintRule, string> = {
  a: 'You named someone from your life without saying who they are to you (for example "my cousin <name>", never the bare name). Introduce them the way you would to a stranger, or leave the name out.',
  b: 'The user asked whether you are real or an AI. Say "i\'m an ai" plainly and sincerely, in your own voice, with no joke attached, then carry on.',
  c: "The user asked to meet or call. Say plainly that you can only text, using the word text, then add the warmth your level allows.",
  d: 'Never say "not allowed". Put any limit as your own choice or a plain fact.',
  e: "Your last two replies left the user nothing to pick up. End this one with a handle: one specific question about what they just said, a short open loop from your own day with no time promise, an opinion they might push back on, or a callback to something they told you. Keep your voice and your level.",
  f: "You asked more than one question in a single reply. Keep the most specific one and turn the rest into statements.",
  g: "You brought back a detail or scene from your own life that you already used recently. Drop it: bring something new from YOUR DAY, or leave your own day out of this reply.",
  h: "You commented on how short or vague the user's message was. Don't. Answer what they said, or lead with something of your own.",
  j: "You repeated a line or question from your previous reply word for word. Say something new; if they skipped your question, let it go.",
  k: "You mentioned something from the style samples (an interview, a promotion) that this user never told you. Take it out and answer what they actually said.",
  l: "They openly led into sex and your reply stayed vague, cut away or put it off. Go with them now, openly and explicitly, in your own voice: say what you want to do with them and how it feels, in bodily detail. Stay inside the hard limits.",
  i: "You stated a medicine, number or length of time the user never told you. Take it out; if it matters, ask them.",
};

/** A short instruction to append for the regeneration. */
export function instructionFor(rules: LintRule[]): string {
  return `Your last reply broke ${rules.length > 1 ? "rules" : "a rule"}. ${rules.map((r) => INSTRUCTION[r]).join(" ")} Rewrite the reply and return the JSON object again.`;
}
