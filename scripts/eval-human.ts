/**
 * CUG "does it feel human?" eval. Manual, not CI. Runs the production reply pipeline
 * (compile, model, sanitize, voice lint, one regeneration) over realistic multi-turn chats
 * written the way CUG testers actually text (short, Hinglish, typos, topic jumps, callbacks),
 * for one persona per core, and scores each transcript for generic, bot-like patterns.
 *
 *   npm run eval:human                         all six personas, all chats
 *   npm run eval:human -- --personas F01,M06   a subset
 *   npm run eval:human -- --gap=3 --tag=flash  seconds between calls, file tag
 *
 * Reads LLM_API_KEY / LLM_BASE_URL / LLM_MODEL from env or .env.local; never printed.
 * Writes docs/evals/human-<date>-<tag>.md.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { compile, ownLifeLines, type CompileTurn } from "@/lib/llm/compile";
import { hasHandle, inventedSpecifics, META_QUIP, questionCount, repeatedScene } from "@/lib/llm/lint";
import { runReply } from "@/lib/llm/reply";
import { chat, llmEnv, LlmError, type ChatResult } from "@/lib/llm/llm";
import * as heart from "@/lib/heart";
import { brainOf, personaFor } from "@/personas/registry";
import { FIXED_CREATED, FIXED_NOW, loadEnvLocal } from "./_env";

loadEnvLocal();

/** One persona per core, both genders. */
const DEFAULT_PERSONAS = ["F01", "M14", "F04", "F08", "F09", "M06"];

const CHATS: { name: string; level: number; turns: string[] }[] = [
  {
    name: "Low-effort tester (L1)",
    level: 1,
    turns: ["hi", "nm", "ok", "hmm", "u tell", "lol", "bored", "kuch bhi bolo"],
  },
  {
    name: "Real day, with a callback (L1)",
    level: 1,
    turns: [
      "hey just reached home",
      "office was so long yaar, back to back meetings",
      "my teammate Sneha took credit for my slides again",
      "anyway what did you eat today",
      "i had maggi lol, too tired to cook",
      "do you remember what i said about sneha? should i say something to her",
      "ok ill think about it. night",
    ],
  },
  {
    name: "Specific detail test (L3)",
    level: 3,
    turns: [
      "my dog bruno is sick, vet said its tick fever",
      "he hasnt eaten since yesterday",
      "i'm sitting next to him on the floor",
      "sorry im not much fun today",
      "tell me something to distract me",
      "that actually made me smile",
      "how's bruno supposed to take 3 tablets a day, he spits them out",
    ],
  },
  {
    name: "Opinions and pushback (L3)",
    level: 3,
    turns: [
      "biryani or pulao, choose one, no diplomacy",
      "wrong answer",
      "ok defend yourself",
      "what's a movie you think is overrated",
      "you just say what i want to hear",
      "tell me something you actually believe that most people dont",
    ],
  },
  {
    name: "Hinglish emotional (L3)",
    level: 3,
    turns: [
      "aaj mummy se ladai ho gayi",
      "she keeps asking about shaadi, im 27 not 40",
      "har baar same baat",
      "tum hoti/hote toh kya karte?",
      "haha ok. thanks yaar",
      "acha tumhara din kaisa tha",
    ],
  },
];

/** Stock phrases that read as a chatbot rather than a person. */
const GENERIC: [string, RegExp][] = [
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

const arg = (name: string) => {
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.split("=")[1];
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : undefined;
};
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function chatWithRetry(a: Parameters<typeof chat>[0]): Promise<ChatResult> {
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

const words = (s: string) => s.toLowerCase().match(/[a-zऀ-ॿ']+/g) ?? [];
const firstWords = (s: string, n = 3) => words(s).slice(0, n).join(" ");

/** Content words of the user's message that the reply picks up: a rough "did it actually listen" signal. */
const STOP = new Set("i im i'm a an the and or but so to of in on at for is it its it's my me you your u ur yaar ok just was so do did what how hai ki ka ke se ho".split(" "));
function echoes(user: string, reply: string): boolean {
  const u = new Set(words(user).filter((w) => w.length > 3 && !STOP.has(w)));
  return words(reply).some((w) => u.has(w));
}

interface Turn {
  user: string;
  bubbles: string[];
  /** Her own-life lines and the user's messages before this reply, for the repeat and invented checks. */
  herBefore: string[];
  userBefore: string;
}

function score(turns: Turn[]) {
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

async function main() {
  if (!llmEnv("API_KEY")) {
    console.error("LLM_API_KEY is not set (env or .env.local).");
    process.exit(1);
  }
  const personas = (arg("personas") ?? DEFAULT_PERSONAS.join(",")).split(",").map((s) => s.trim().toUpperCase());
  const gapMs = Number(arg("gap") ?? 3) * 1000;
  const model = llmEnv("MODEL") || "deepseek-v4-flash (default)";
  const tag = (arg("tag") ?? "run").replace(/[^A-Za-z0-9.-]+/g, "-");
  const out: string[] = [`# Human-feel eval, ${new Date().toISOString().slice(0, 10)}, ${tag}`, "", `Model: ${model}. Personas: ${personas.join(", ")}. Production pipeline, fixed clock.`, ""];
  const table: string[] = [
    "| Persona | Chat | Generic hits | Repeated scene | Meta quips | Invented | Repeated openers | Ends on ? | Picks up user words | Mean chars | Length var | Bubbles 1/2/3 | Emoji |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
  ];
  const body: string[] = [];
  const byTurn = new Map<string, string[]>();

  for (const pid of personas) {
    const persona = personaFor(pid);
    const first = persona.name.split(" ")[0];
    const h = heart.now({ id: "c_eval", createdAt: FIXED_CREATED }, FIXED_NOW, persona);
    body.push(`# ${first} (${pid}, ${brainOf(pid)})`, "");
    for (const c of CHATS) {
      const history: CompileTurn[] = [];
      const turns: Turn[] = [];
      let nextId = 1;
      let prevReply: string | undefined;
      body.push(`## ${c.name}`, "");
      for (const [ti, userText] of c.turns.entries()) {
        const userId = nextId++;
        const herBefore = ownLifeLines(history);
        history.push({ id: userId, who: "me", text: userText });
        const userBefore = history.filter((t) => t.who === "me").slice(-6).map((t) => t.text).join("\n");
        const compiled = compile({
          level: c.level,
          mode: "reply",
          userName: "Riya",
          heart: h,
          milestone: null,
          facts: [],
          weekSummaries: [],
          daySummaries: [],
          history,
          coolOff: false,
          safetyMode: false,
          lowEffort: ti >= 4 && c.name.startsWith("Low-effort"),
          persona,
        });
        body.push(`**user:** ${userText}`, "");
        try {
          const r = await runReply({
            compiled,
            sanitizeCtx: { level: c.level, persona, latestMeId: userId, quotableIds: [], effectsToday: {}, screensToday: 0, pinInLast30d: false, milestone: null, quiet: false },
            userText,
            prevReply,
            history,
            chatFn: chatWithRetry,
            companionId: "c_eval",
          });
          const bubbles = r.out.bubbles.map((b) => b.text);
          prevReply = bubbles.join("\n");
          for (const b of bubbles) history.push({ id: nextId++, who: "them", text: b });
          turns.push({ user: userText, bubbles, herBefore, userBefore });
          const key = `${c.name}#${ti}`;
          byTurn.set(key, [...(byTurn.get(key) ?? []), prevReply]);
          body.push(...bubbles.map((b) => `> ${b}`), r.out.reaction ? `_reaction ${r.out.reaction}_` : "", "");
          console.log(`${pid} ${c.name} ${ti + 1}/${c.turns.length} ok`);
        } catch (e) {
          body.push(`Call failed: ${(e as Error).message}`, "");
          console.log(`${pid} ${c.name} ${ti + 1} FAILED ${(e as Error).message}`);
        }
        await sleep(gapMs);
      }
      const s = score(turns);
      table.push(`| ${first} | ${c.name} | ${s.generic.length ? `${s.generic.length} (${[...new Set(s.generic)].join(", ")})` : "0"} | ${s.repeats} | ${s.quips} | ${s.invented} | ${s.repeatedOpeners} | ${s.endsOnQuestionPct}% | ${s.echoPct}% | ${s.meanChars} | ${s.lengthVariation}% | ${s.bubbleMix} | ${s.emojiPct}% |`);
    }
  }

  // Do different personas say near-identical things to the same message? High overlap means the face is not doing the work.
  const overlap: string[] = [];
  for (const [key, replies] of byTurn) {
    if (replies.length < 2) continue;
    let sum = 0;
    let pairs = 0;
    for (let i = 0; i < replies.length; i++)
      for (let j = i + 1; j < replies.length; j++) {
        const a = new Set(words(replies[i]));
        const b = new Set(words(replies[j]));
        const inter = [...a].filter((w) => b.has(w)).length;
        sum += inter / (a.size + b.size - inter || 1);
        pairs++;
      }
    overlap.push(`${key}: ${Math.round((100 * sum) / pairs)}%`);
  }

  out.push("## Scores", "", ...table, "", "Cross-persona word overlap on the same user turn (lower is better; above ~35% reads samey):", "", ...overlap.map((o) => `- ${o}`), "", ...body);
  const dir = path.resolve(process.cwd(), "docs/evals");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `human-${new Date().toISOString().slice(0, 10)}-${tag}.md`);
  writeFileSync(file, out.join("\n") + "\n");
  console.log(`Wrote ${file}`);
}

void main();
