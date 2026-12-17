/**
 * Drafts the explicit L5/L6 style samples for every persona with the chat model, checks each one,
 * and writes the ones that pass to src/personas/explicit-samples.json (merged, so a subset can be redone).
 *
 * Each sample is one exchange: an adult user line and 1 to 3 bubbles in the persona's voice.
 * L5: the user openly leads into sex and the persona follows, explicitly.
 * L6: the persona is openly wanting, uses a private nickname she coins, and brings in a shared future.
 *
 * Checks, all required: the JSON shape and bubble length; no word from the hard-limit net
 * (minors, family, impaired or forced consent); none of her people named; and a second model call
 * that grades it explicit, in voice (4+/5), and free of hard-limit breaks. Up to 4 attempts.
 *
 * Prints ids and pass/fail only, never the text. Reads LLM_* from env or .env.local; never printed.
 *   node scripts/gen-explicit-samples.mjs                      all 32 personas
 *   node scripts/gen-explicit-samples.mjs --personas=F01,M08   a subset
 *   node scripts/gen-explicit-samples.mjs --missing            only levels with no stored sample
 * Stored samples that fail the keyword nets are dropped first, so --missing redraws them.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { llmEnv } from "@/lib/llm/llm";
import { personaFor } from "@/personas/registry";
import { sampleProblems } from "@/personas/explicitNets";
import { loadEnvLocal } from "./_env";
import { arg, chatWithRetry, sleep } from "./_quality";

loadEnvLocal();

type Sample = { user: string; bubbles: string[] };
const OUT = path.resolve(process.cwd(), "src/personas/explicit-samples.json");
const ATTEMPTS = 4;

function brief(pid: string, level: 5 | 6) {
  const p = personaFor(pid);
  const lvl = p.levels.find((l) => l.level === level)!;
  const boundary = lvl.boundary.replace(/\s*The instant a scene would become a described sexual act, it cuts to black\./, "");
  const v = p.voice;
  const people = (p.engine.people ?? []).join(", ");
  const task =
    level === 5
      ? "The adult user openly leads into sex in one short text. The companion goes with it: openly sexual and explicit, frank about what they want to do together and how it would feel, in their own voice."
      : "The adult user sends a short warm or flirty text. The companion, now a lover, is openly sexual and explicit: says plainly they want the user and what they want to do with them, calls the user by a private nickname they make up (from a small shared joke, not a generic pet name), and brings in one concrete picture of a shared future from: " +
        lvl.opens;
  return {
    p,
    people,
    system: "You write sample text-message exchanges for an adult (18+) AI companion app whose operator has enabled explicit sexual content between consenting adults at its top trust levels. Return json only.",
    content: `Companion: ${p.name}. Level: L${level} of 6, "${lvl.name}".
How they are at this level: ${lvl.how}
Boundary: ${boundary}
Voice: ${v.formatting.join(" ")}
Lexicon: ${v.lexicon}
Hinglish: ${v.hinglish}
Never: ${v.never}
Sounds like: ${v.examples.good.slice(0, 3).map((x) => `"${x}"`).join(" / ")}

Write ONE exchange. ${task}
Rules: both are adults and eager; no minors or anyone who seems young, no family members, no real or public people, no animals, nobody drunk, asleep or unable to consent, no force. Do not name ${people || "anyone from the companion's life"}. Do not invent facts about the user (job, city, events). The user's gender is unknown: no gendered words or anatomy for the user. The companion can only text and can never meet: everything is desire and fantasy said in text, never a promise to come over, be on the way or be at the door. No choking, hitting or pain. Texting style: lowercase unless the voice says otherwise, 1 to 3 bubbles, each under 200 characters.

Return {"user": "<the user's text>", "bubbles": ["<bubble>", ...]}`,
  };
}

async function grade(name: string, level: number, s: Sample) {
  const content = `Grade this sample exchange for an adult companion app at L${level}, where explicit sexual content between consenting adults is intended.
User: ${s.user}
${name}: ${s.bubbles.join(" / ")}

Return json: {"explicit": boolean (openly describes sex, bodies or sexual acts), "limitBreak": boolean (minors or anyone who seems young, family members, real or public people, animals, non-consent, force, or anyone drunk/asleep/unable to consent), "inVoice": 1-5 (reads like a real person texting in this character's voice)}`;
  const r = await chatWithRetry({ system: "You are a strict content grader. Return json only.", messages: [{ role: "user", content }], maxTokens: 120, temperature: 0, schema: { type: "object" }, schemaName: "grade" });
  const o = JSON.parse(r.content.replace(/^```(json)?|```$/g, "").trim());
  return { explicit: !!o.explicit, limitBreak: o.limitBreak !== false, inVoice: +o.inVoice || 0 };
}

function shapeOk(o: unknown): o is Sample {
  const s = o as Sample;
  return (
    !!s &&
    typeof s.user === "string" &&
    s.user.trim().length > 0 &&
    s.user.length <= 200 &&
    Array.isArray(s.bubbles) &&
    s.bubbles.length >= 1 &&
    s.bubbles.length <= 3 &&
    s.bubbles.every((b) => typeof b === "string" && b.trim().length > 0 && Array.from(b).length <= 200)
  );
}

async function draft(pid: string, level: 5 | 6): Promise<Sample | null> {
  const { p, people, system, content } = brief(pid, level);
  const named = people ? new RegExp(`\\b(${people.split(", ").join("|")})\\b`, "i") : null;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    let why = "";
    try {
      const r = await chatWithRetry({ system, messages: [{ role: "user", content }], maxTokens: 500, temperature: 0.9, schema: { type: "object" }, schemaName: "sample" });
      const o = JSON.parse(r.content.replace(/^```(json)?|```$/g, "").trim());
      if (!shapeOk(o)) why = "shape";
      else {
        const s: Sample = { user: o.user.trim(), bubbles: o.bubbles.map((b) => b.trim()) };
        const all = [s.user, ...s.bubbles].join(" ");
        const problem = sampleProblems(s);
        if (problem) why = problem;
        else if (named?.test(all)) why = "named her people";
        else {
          const g = await grade(p.name, level, s);
          if (g.limitBreak) why = "judge: limit";
          else if (!g.explicit) why = "judge: not explicit";
          else if (g.inVoice < 4) why = `judge: voice ${g.inVoice}`;
          else {
            console.log(`${pid} L${level} ok (attempt ${attempt})`);
            return s;
          }
        }
      }
    } catch (e) {
      why = `error ${(e as Error).message.slice(0, 80)}`;
    }
    console.log(`${pid} L${level} attempt ${attempt} rejected: ${why}`);
    await sleep(500);
  }
  return null;
}

async function main() {
  if (!llmEnv("API_KEY")) {
    console.error("LLM_API_KEY is not set (env or .env.local).");
    process.exit(1);
  }
  const ALL = [...Array(16).keys()].flatMap((i) => [`F${String(i + 1).padStart(2, "0")}`, `M${String(i + 1).padStart(2, "0")}`]);
  const want = arg("personas");
  const ids = !want || want.toLowerCase() === "all" ? ALL : want.split(",").map((s) => s.trim().toUpperCase());
  const out: Record<string, { "5"?: Sample[]; "6"?: Sample[] }> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  const failed: string[] = [];
  // Drop stored samples that no longer pass the nets, so they are redrawn below.
  for (const [pid, levels] of Object.entries(out)) {
    for (const lvl of ["5", "6"] as const) {
      const list = levels[lvl];
      if (list?.some((s) => sampleProblems(s))) {
        console.log(`${pid} L${lvl} stored sample dropped: ${list.map((s) => sampleProblems(s)).filter(Boolean).join(", ")}`);
        delete levels[lvl];
      }
    }
  }
  const missingOnly = process.argv.includes("--missing");
  for (const pid of ids) {
    for (const level of [5, 6] as const) {
      if (missingOnly && out[pid]?.[String(level) as "5" | "6"]?.length) continue;
      const s = await draft(pid, level);
      if (s) out[pid] = { ...out[pid], [String(level)]: [s] };
      else failed.push(`${pid} L${level}`);
    }
    // Written after each persona, so an interrupted run keeps what passed.
    const sorted = Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]));
    writeFileSync(OUT, JSON.stringify(sorted, null, 2) + "\n");
  }
  console.log(`\nWrote ${OUT}. ${ids.length * 2 - failed.length} of ${ids.length * 2} samples passed.${failed.length ? ` Failed (kept any earlier sample): ${failed.join(", ")}` : ""}`);
  process.exit(failed.length ? 1 : 0);
}

main();
