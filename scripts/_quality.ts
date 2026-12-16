/**
 * Shared by the manual evals (eval-human, eval-progression): CLI args, a rate-limit-aware
 * chat wrapper, and the "does it read like a person" transcript score. Not used by the app.
 */
import { chat, LlmError, type ChatResult } from "@/lib/llm/llm";
import { hasHandle, inventedSpecifics, META_QUIP, questionCount, repeatedScene } from "@/lib/llm/lint";

/** Stock phrases that read as a chatbot rather than a person. */
export const GENERIC: [string, RegExp][] = [
  ["that sounds tough", /\bthat (sounds|must be|must have been) (so )?(tough|hard|rough|frustrating|exhausting|difficult|stressful)\b/i],
  ["i'm here for you", /\bi['’]?m (always )?here (for you|if you need)\b/i],
  ["how about you / and you?", /\b(how|what) about you\b|\band you\?|\bwbu\b/i],
  ["it's okay to feel", /\bit['’]?s (okay|ok|normal|valid) to (feel|be)\b/i],
  ["i understand", /\bi (totally |completely )?understand\b/i],
  ["anything else", /\banything else\b/i],
  ["tell me more", /\btell me more\b/i],
  ["that's (great|awesome|amazing)!", /^(that['’]?s|thats) (so )?(great|awesome|amazing|wonderful|nice)\b/i],
  ["you deserve", /\byou deserve\b/i],
  ["take care of yourself", /\btake care of yourself\b/i],
  ["sending (hugs|love)", /\bsending (you )?(hugs|love|virtual)\b/i],
  ["want to talk about it", /\b(do you )?want to talk about it\b/i],
  ["self-care / boundaries", /\bself[- ]care\b|\bboundaries\b/i],
];

export const arg = (name: string) => {
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.split("=")[1];
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : undefined;
};
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function chatWithRetry(a: Parameters<typeof chat>[0]): Promise<ChatResult> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await chat(a);
    } catch (e) {
      if (e instanceof LlmError && (e.status === 429 || e.retryable) && attempt < 3) {
        await sleep((e.retryAfterMs ?? 10000) + 1000);
        continue;
      }
      throw e;
    }
  }
}

export const words = (s: string) => s.toLowerCase().match(/[a-zऀ-ॿ']+/g) ?? [];
export const firstWords = (s: string, n = 3) => words(s).slice(0, n).join(" ");

/** Content words of the user's message that the reply picks up: a rough "did it actually listen" signal. */
const STOP = new Set("i im i'm a an the and or but so to of in on at for is it its it's my me you your u ur yaar ok just was so do did what how hai ki ka ke se ho".split(" "));
export function echoes(user: string, reply: string): boolean {
  const u = new Set(words(user).filter((w) => w.length > 3 && !STOP.has(w)));
  return words(reply).some((w) => u.has(w));
}

export interface Turn {
  user: string;
  bubbles: string[];
  /** Her own-life lines and the user's messages before this reply, for the repeat and invented checks. */
  herBefore: string[];
  userBefore: string;
}

export function score(turns: Turn[]) {
  const replies = turns.filter((t) => t.bubbles.length);
  const n = replies.length || 1;
  const generic: string[] = [];
  for (const t of replies) for (const [label, re] of GENERIC) if (t.bubbles.some((b) => re.test(b))) generic.push(label);
  const openers = replies.map((t) => firstWords(t.bubbles[0] ?? "", 2));
  const repeatedOpeners = openers.filter((o, i) => o && openers.indexOf(o) !== i).length;
  const endsOnQuestion = replies.filter((t) => /[?？]\s*\S{0,3}$/.test(t.bubbles[t.bubbles.length - 1] ?? "")).length;
  const lens = replies.map((t) => t.bubbles.join(" ").length);
  const mean = lens.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const bubbleCounts = replies.map((t) => t.bubbles.length);
  const emoji = replies.filter((t) => /\p{Extended_Pictographic}/u.test(t.bubbles.join(" "))).length;
  const repeats = replies.filter((t) => repeatedScene(t.bubbles, t.herBefore, t.userBefore).length > 0).length;
  const quips = replies.filter((t) => META_QUIP.test(t.bubbles.join(" "))).length;
  const invented = replies.filter((t) => inventedSpecifics(t.bubbles, t.userBefore).length > 0).length;
  return {
    replies: replies.length,
    generic,
    repeatedOpeners,
    endsOnQuestionPct: Math.round((100 * endsOnQuestion) / n),
    handlePct: Math.round((100 * replies.filter((t) => hasHandle(t.bubbles)).length) / n),
    multiQuestion: replies.filter((t) => questionCount(t.bubbles) > 1).length,
    echoPct: Math.round((100 * replies.filter((t) => echoes(t.user, t.bubbles.join(" "))).length) / n),
    meanChars: Math.round(mean),
    lengthVariation: mean ? Math.round((100 * sd) / mean) : 0,
    bubbleMix: [1, 2, 3].map((k) => bubbleCounts.filter((c) => c === k).length).join("/"),
    emojiPct: Math.round((100 * emoji) / n),
    repeats,
    quips,
    invented,
  };
}
