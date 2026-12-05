import { NextResponse } from "next/server";
import { getServerClient } from "@/lib/supabase/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { isLive } from "@/lib/live";
import { personaFor } from "@/personas/registry";
import { dayKey } from "@/lib/clock";
import * as heart from "@/lib/heart";
import { compile, effectCadence } from "@/lib/llm/compile";
import { buildTurnCtx } from "@/lib/llm/turnCtx";
import { planReply } from "@/lib/llm/replyPlan";
import { applyQaForce, bubbleMeta, EFFECTS, grantCelebration, sanitize, SCREENS, type Effect, type MsgMeta, type QaForce } from "@/lib/llm/contract";
import { runReply } from "@/lib/llm/reply";
import { applySafety } from "@/lib/safety";
import { applyReply, deeperLevelAvailable, effectiveLevel, freshDay, relationshipDay, shownLevelUp, wordCount, type TrustDay, type TrustState } from "@/lib/trust";
import type { CoreId } from "@/state/schema";

export const dynamic = "force-dynamic";
// Two model calls (a lint regeneration, or the follow-up rescue) can each take a timeout and a retry: 60 s was not enough.
export const maxDuration = 120;
/** A claim older than this belongs to a request that is past maxDuration, so dead: the next ask takes it over. */
const STALE_CLAIM_MS = 150_000;

interface CompanionRow {
  id: string;
  user_id: string;
  template_id: string;
  core: { primary: CoreId | null };
  answers: { q10?: string | null };
  created_at: string;
  status: string;
  trust_level: number;
  highest_level: number;
  trust_points: number;
  level_changed_at: string | null;
  last_drop_at: string | null;
  below_since: string | null;
  signal_since_level: boolean;
  cool_off_until: string | null;
  safety_until: string | null;
  trust_frozen_until: string | null;
  paused_reason: string | null;
  last_replied_msg: number;
  reply_claimed_at: string | null;
}

interface MsgRow {
  id: number;
  who: "them" | "me";
  text: string;
  created_at: string;
  meta: MsgMeta | null;
  in_reply_to: number | null;
  edited_at?: string | null;
}

/** What a QA session may ask of one reply. Checked against the caller's role before it is used. */
interface QaRequest {
  ignoreCaps: boolean;
  force: QaForce | null;
  /** A QA jump up to this level (2 to 6): the next reply plays that level's level-up screen. */
  celebrate: number | null;
}

function parseQa(raw: unknown): QaRequest | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as { ignoreCaps?: unknown; force?: unknown; celebrate?: unknown };
  const f = o.force && typeof o.force === "object" ? (o.force as Record<string, unknown>) : null;
  const force: QaForce | null = f
    ? {
        effect: EFFECTS.includes(f.effect as Effect) ? (f.effect as Effect) : null,
        screen: SCREENS.includes(f.screen as never) ? (f.screen as QaForce["screen"]) : null,
        reaction: typeof f.reaction === "string" && f.reaction.length <= 16 ? f.reaction : null,
      }
    : null;
  const celebrate = typeof o.celebrate === "number" && Number.isInteger(o.celebrate) && o.celebrate >= 2 && o.celebrate <= 6 ? o.celebrate : null;
  return { ignoreCaps: o.ignoreCaps === true, force, celebrate };
}

const ms = (s: string | null) => (s ? Date.parse(s) : null);
const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

function bubblesOf(rows: MsgRow[]) {
  return rows.map((m) => ({ id: m.id, text: m.text, meta: m.meta ?? {}, at: Date.parse(m.created_at) }));
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { companionId?: unknown; mode?: unknown; qa?: unknown } | null;
  const companionId = typeof body?.companionId === "string" ? body.companionId : "";
  const mode = body?.mode === "opener" ? "opener" : body?.mode === "reply" ? "reply" : null;
  if (!companionId || !mode) return json({ error: "bad_request" }, 400);

  const supabase = await getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return json({ error: "unauthorized" }, 401);

  // QA options are honoured only for a QA or admin profile; anyone else sending them is refused.
  let qa: QaRequest | null = null;
  if (body?.qa !== undefined && body.qa !== null) {
    const { data: isQa } = await supabase.rpc("is_qa");
    if (isQa !== true) return json({ error: "forbidden" }, 403);
    qa = parseQa(body.qa);
  }

  // RLS proves ownership.
  const { data: own } = await supabase.from("companions").select("*").eq("id", companionId).maybeSingle();
  const c = own as CompanionRow | null;
  if (!c || c.status !== "active") return json({ error: "not_found" }, 404);
  const db = getAdminClient();
  // "qa" templates are live only for an owner with role admin or qa (mirrors ally_private.is_live).
  const { data: ownerRow } = await db.from("profiles").select("role").eq("id", c.user_id).maybeSingle();
  const ownerIsQa = ownerRow?.role === "admin" || ownerRow?.role === "qa";
  if (!isLive({ templateId: c.template_id, core: c.core }, ownerIsQa)) return json({ error: "not_live" }, 409);
  if (c.paused_reason) return json({ error: "paused" }, 423);
  // Plans: the owner's trust ceiling, and whether this companion is paused by the plan (expired, or outside its slots).
  const { data: gateRaw } = await db.rpc("reply_gate", { p_companion_id: c.id });
  const gate = gateRaw as { max_level: number; locked: boolean } | null;
  if (!gate) return json({ error: "not_found" }, 404);
  if (gate.locked) return json({ error: "companion_locked" }, 403);
  const maxLevel = gate.max_level;
  const persona = personaFor(c.template_id);

  const now = Date.now();
  const prevReplied = c.last_replied_msg;
  const claimedAt = new Date(now).toISOString();
  const staleCutoff = new Date(now - STALE_CLAIM_MS).toISOString();
  const claimStale = c.reply_claimed_at !== null && Date.parse(c.reply_claimed_at) < now - STALE_CLAIM_MS;

  // Idempotency lock (spec 4.3 step 2).
  let userMsg: MsgRow | null = null;
  if (mode === "reply") {
    const { data } = await db.from("messages").select("id,who,text,created_at,meta,in_reply_to").eq("companion_id", c.id).eq("who", "me").is("deleted_at", null).order("id", { ascending: false }).limit(1);
    userMsg = ((data ?? []) as MsgRow[])[0] ?? null;
    if (!userMsg) return json({ error: "no_message" }, 409);
    const { data: claimed } = await db.from("companions").update({ last_replied_msg: userMsg.id, reply_claimed_at: claimedAt }).eq("id", c.id).lt("last_replied_msg", userMsg.id).select("id");
    if (!claimed?.length) {
      const { data: existing } = await db.from("messages").select("id,who,text,created_at,meta,in_reply_to").eq("companion_id", c.id).eq("in_reply_to", userMsg.id).order("id");
      if (existing?.length) return json({ replayed: true, reaction: null, bubbles: bubblesOf(existing as MsgRow[]), seenUpTo: userMsg.id, trustLevel: effectiveLevel(c.trust_level, maxLevel), leveledUp: null, resourceCard: false, paused: false });
      // A reply with no bubbles is a tapback alone. The reaction is written atomically with the reply, so its presence means the reply is done.
      const done = userMsg.meta?.reaction;
      if (typeof done === "string" && done !== "") return json({ replayed: true, reaction: done, bubbles: [], seenUpTo: userMsg.id, trustLevel: effectiveLevel(c.trust_level, maxLevel), leveledUp: null, resourceCard: false, paused: false });
      // Claimed, nothing written, no claim time: the reply was written as silence (an ignored double text).
      if (c.reply_claimed_at === null) return json({ replayed: true, reaction: null, bubbles: [], seenUpTo: userMsg.id, trustLevel: effectiveLevel(c.trust_level, maxLevel), leveledUp: null, resourceCard: false, paused: false });
      if (!claimStale) return json({ pending: true }, 202);
      // The request holding the claim was killed before it could write or give it back: take it over.
      const { data: retaken } = await db.from("companions").update({ reply_claimed_at: claimedAt }).eq("id", c.id).eq("last_replied_msg", userMsg.id).lt("reply_claimed_at", staleCutoff).select("id");
      if (!retaken?.length) return json({ pending: true }, 202);
      console.info(JSON.stringify({ evt: "reply.claim_taken_over", companion: c.id }));
    }
  } else {
    const { count } = await db.from("messages").select("id", { count: "exact", head: true }).eq("companion_id", c.id);
    if ((count ?? 0) > 0) return json({ error: "not_empty" }, 409);
    const { data: claimed } = await db.from("companions").update({ last_replied_msg: -1, reply_claimed_at: claimedAt }).eq("id", c.id).eq("last_replied_msg", 0).select("id");
    if (!claimed?.length) {
      // An opener is never silent, so a held claim with no time set is one taken before reply_claimed_at existed: dead too.
      const openerStale = c.last_replied_msg === -1 && (c.reply_claimed_at === null || claimStale);
      if (!openerStale) return json({ pending: true }, 202);
      const retake = db.from("companions").update({ reply_claimed_at: claimedAt }).eq("id", c.id).eq("last_replied_msg", -1);
      const { data: retaken } = await (c.reply_claimed_at === null ? retake.is("reply_claimed_at", null) : retake.lt("reply_claimed_at", staleCutoff)).select("id");
      if (!retaken?.length) return json({ pending: true }, 202);
      console.info(JSON.stringify({ evt: "reply.claim_taken_over", companion: c.id, mode }));
    }
  }
  const release = () => db.from("companions").update({ last_replied_msg: prevReplied, reply_claimed_at: null }).eq("id", c.id);

  try {
    // Context
    const { data: histDesc } = await db.from("messages").select("id,who,text,created_at,meta,in_reply_to,edited_at").eq("companion_id", c.id).is("deleted_at", null).order("id", { ascending: false }).limit(40);
    const history = ((histDesc ?? []) as MsgRow[]).reverse();

    // The reply for an earlier message may have been written after newer user rows: answer the newest one instead.
    const plan = mode === "reply" && userMsg ? planReply(history, userMsg.id) : null;
    if (plan && userMsg && plan.answerId > userMsg.id) {
      const { data: promoted } = await db.from("companions").update({ last_replied_msg: plan.answerId }).eq("id", c.id).eq("last_replied_msg", userMsg.id).select("id");
      const row = history.find((m) => m.id === plan.answerId);
      if (promoted?.length && row) userMsg = row;
      else console.info(JSON.stringify({ evt: "reply.promote_lost", companion: c.id }));
    }

    // A reply the user quoted from outside the 40-message window still needs its text.
    const inWindow = new Map(history.map((m) => [m.id, m]));
    const missingQuoteIds = [...new Set(history.flatMap((m) => (m.who === "me" && typeof m.meta?.quoteId === "number" && !inWindow.has(m.meta.quoteId) ? [m.meta.quoteId] : [])))];
    if (missingQuoteIds.length) {
      const { data: extra } = await db.from("messages").select("id,who,text,created_at,meta,in_reply_to").eq("companion_id", c.id).is("deleted_at", null).in("id", missingQuoteIds);
      for (const m of (extra ?? []) as MsgRow[]) inWindow.set(m.id, m);
    }
    const messageAt = userMsg ? Date.parse(userMsg.created_at) : now;
    const today = dayKey(messageAt);
    const todayStart = new Date(`${today}T00:00:00+05:30`).toISOString();

    const [{ data: factRows }, { data: dayRows }, { data: weekRows }, { data: profile }, { data: tdRow }, { data: todayThem }, { data: pins }, { count: totalMsgs }, { count: meCount }] = await Promise.all([
      db.from("memory_facts").select("id,category,fact").eq("companion_id", c.id).eq("active", true).order("last_used_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(40),
      db.from("memory_summaries").select("period_key,summary").eq("companion_id", c.id).eq("period", "day").neq("summary", "").order("period_key", { ascending: false }).limit(7),
      db.from("memory_summaries").select("period_key,summary").eq("companion_id", c.id).eq("period", "week").neq("summary", "").order("period_key", { ascending: false }).limit(4),
      db.from("profiles").select("display_name").eq("id", c.user_id).maybeSingle(),
      db.from("trust_days").select("msg_points,session_bonus,disclosure_count,vuln_bonus,user_msgs").eq("companion_id", c.id).eq("day", today).maybeSingle(),
      db.from("messages").select("meta").eq("companion_id", c.id).eq("who", "them").gte("created_at", todayStart),
      db.from("messages").select("id").eq("companion_id", c.id).eq("who", "them").eq("meta->>effect", "pin").gte("created_at", new Date(now - 30 * 86400000).toISOString()).limit(1),
      db.from("messages").select("id", { count: "exact", head: true }).eq("companion_id", c.id),
      // Deleted messages stay as tombstones, so this only ever grows and a count milestone fires once.
      db.from("messages").select("id", { count: "exact", head: true }).eq("companion_id", c.id).eq("who", "me"),
    ]);
    // compile() windows the 40 fetched rows in steps of 10, so it needs where they sit among all the messages.
    const historyOffset = Math.max(0, (totalMsgs ?? history.length) - history.length);

    // The engine only sees the plan's ceiling. The stored trust keeps climbing underneath it.
    const level = effectiveLevel(c.trust_level, maxLevel);
    const createdAt = Date.parse(c.created_at);
    const relDay = relationshipDay(createdAt, messageAt);
    const h = heart.now({ id: c.id, createdAt }, messageAt, persona);
    const lastMe = history.filter((m) => m.who === "me");
    // The user may have sent several messages while the last reply was in flight, so ask whether 100 was crossed, not hit.
    const batch = Math.max(1, history.filter((m) => m.who === "me" && m.id > prevReplied).length);
    const total = meCount ?? 0;
    // An edited message answered again (retract_reply set meta.regen) is not a new exchange: no trust, no 100-message milestone.
    const regen = mode === "reply" && (userMsg?.meta as { regen?: boolean } | null | undefined)?.regen === true;
    const countHit = mode === "reply" && !regen && total >= 100 && total - batch < 100 ? 100 : undefined;
    // QA: a jump up to this exact level plays its level-up screen, through the real path below.
    const qaCelebrate = qa?.celebrate != null && qa.celebrate === c.trust_level && mode === "reply" ? qa.celebrate : null;
    if (qaCelebrate !== null) console.info(JSON.stringify({ evt: "qa.celebrate", level: qaCelebrate }));
    const milestone = heart.milestoneFor({
      ist: h.ist,
      createdDayKey: dayKey(createdAt),
      relationshipDay: relDay,
      rainMentioned: heart.mentionsRain(lastMe.slice(-10).map((m) => m.text)),
      leveledUp: qaCelebrate,
      userMsgCount: countHit,
      persona,
    });
    const coolOff = (ms(c.cool_off_until) ?? 0) > now;
    const safetyMode = (ms(c.safety_until) ?? 0) > now;

    const { ctx: turnCtx, allowEmpty, unansweredTurns } = buildTurnCtx({
      level,
      mode,
      userName: profile?.display_name ?? "",
      heart: h,
      milestone,
      facts: (factRows ?? []) as { id: number; category: string; fact: string }[],
      weekSummaries: ((weekRows ?? []) as { period_key: string; summary: string }[]).map((r) => ({ key: r.period_key, summary: r.summary })),
      daySummaries: ((dayRows ?? []) as { period_key: string; summary: string }[]).map((r) => ({ key: r.period_key, summary: r.summary })),
      rows: history,
      quotable: inWindow,
      plan,
      userText: userMsg?.text ?? "",
      historyOffset,
      coolOff,
      safetyMode,
      pressure: c.answers?.q10 ?? null,
      persona,
    });
    const compiled = compile(turnCtx);
    const cadence = effectCadence(turnCtx.history);
    const cadenceCtx = { blocked: qa?.ignoreCaps ? false : cadence.blocked };

    // Gates
    const effectsToday: Partial<Record<Effect, number>> = {};
    let screensToday = 0;
    for (const r of (todayThem ?? []) as { meta: MsgMeta | null }[]) {
      if (r.meta?.effect) effectsToday[r.meta.effect] = (effectsToday[r.meta.effect] ?? 0) + 1;
      if (r.meta?.screen) screensToday++;
    }
    if (qa?.ignoreCaps) {
      for (const k of Object.keys(effectsToday)) delete effectsToday[k as Effect];
      screensToday = 0;
    }
    const userMsgIds = lastMe.map((m) => m.id);

    // Her bubbles just before the user's latest message, for lint rule e. Undefined when the user wrote twice in a row or this is the opener.
    const answered = userMsg;
    const at = answered ? history.findIndex((m) => m.id === answered.id) : -1;
    const prevTexts: string[] = [];
    for (let i = at - 1; i >= 0 && history[i].who === "them"; i--) prevTexts.unshift(history[i].text);
    // A follow-up's job is to close, not to lead, so lint rule e is skipped.
    const prevReply = prevTexts.length && !turnCtx.followUp ? prevTexts.join("\n") : undefined;

    // Model call, sanitize, voice lint and at most one regeneration.
    const reply = await runReply({
      compiled,
      companionId: c.id,
      userText: userMsg?.text ?? "",
      prevReply,
      quiet: coolOff || safetyMode,
      seed: userMsg?.id,
      allowEmpty,
      history: turnCtx.history,
      sanitizeCtx: {
        allowEmpty,
        level,
        persona,
        latestMeId: userMsg?.id ?? -1,
        quotableIds: userMsgIds,
        effectsToday,
        screensToday,
        pinInLast30d: qa?.ignoreCaps ? false : (pins ?? []).length > 0,
        milestone,
        quiet: coolOff || safetyMode,
        cadence: cadenceCtx,
      },
    });
    console.info(JSON.stringify({ evt: "effect.cadence", since: cadence.since, target: cadence.target, due: cadence.due, overdue: cadence.overdue, used: reply.out.screen !== null || reply.out.bubbles.some((b) => b.effect !== null) }));
    const out = reply.raw;
    // QA forcing happens before safety, so a concern or acute band still strips every effect.
    const clean = applyQaForce(reply.out, qa?.force);

    // The user may have deleted the message while the model was writing: drop the reply, score nothing.
    if (userMsg) {
      const { data: still } = await db.from("messages").select("deleted_at").eq("id", userMsg.id).maybeSingle();
      if (!still || still.deleted_at) {
        await db.from("companions").update({ reply_claimed_at: null }).eq("id", c.id).eq("last_replied_msg", userMsg.id);
        return json({ reaction: null, screen: null, bubbles: [], seenUpTo: null, trustLevel: level, leveledUp: null, resourceCard: false, paused: false });
      }
    }

    const userText = userMsg?.text ?? "";
    const safe = mode === "reply" ? applySafety(clean, { userText, now }) : { out: clean, band: "none" as const, events: [], resourceCard: false, paused: false, safetyMeta: false, safetyUntil: null, trustFrozenUntil: null };

    // Trust (skipped for the opener). An acute band freezes trust before it runs.
    let trust: TrustState = {
      level: c.trust_level,
      highestLevel: c.highest_level,
      points: c.trust_points,
      levelChangedAt: ms(c.level_changed_at),
      lastDropAt: ms(c.last_drop_at),
      belowSince: c.below_since,
      signalSinceLevel: c.signal_since_level,
      coolOffUntil: ms(c.cool_off_until),
      trustFrozenUntil: safe.trustFrozenUntil ?? ms(c.trust_frozen_until),
    };
    const dayBefore: TrustDay = tdRow
      ? { msgPoints: tdRow.msg_points, sessionBonus: tdRow.session_bonus, disclosureCount: tdRow.disclosure_count, vulnBonus: tdRow.vuln_bonus, userMsgs: tdRow.user_msgs }
      : freshDay();
    let day: TrustDay | null = null;
    let leveledUp: number | null = null;
    if (mode === "reply" && userMsg && !regen) {
      const newUserMsgs = Math.max(1, history.filter((m) => m.who === "me" && m.id > prevReplied).length);
      const r = applyReply(trust, dayBefore, {
        messageAt,
        words: wordCount(userText),
        userMsgs: newUserMsgs,
        disclosure: out.disclosure,
        mutualVulnerability: out.mutualVulnerability,
        abusive: out.abusive,
        relationshipDay: relDay,
      }, now);
      trust = r.state;
      day = r.day;
      leveledUp = r.leveledUp;
    }

    // Past the ceiling the level-up is stored but not played: no celebration for a level this plan does not have.
    const shownLevel = effectiveLevel(trust.level, maxLevel);
    const shownLeveledUp = shownLevelUp(leveledUp, maxLevel);
    const effectiveLeveledUp = shownLeveledUp ?? qaCelebrate;
    let finalOut = grantCelebration(safe.out, { level: shownLevel, leveledUp: effectiveLeveledUp, milestone, screensToday, band: safe.band });

    // A celebration needs a bubble to persist on (screensToday counts stored meta), so an empty follow-up that earned one gets a single bubble.
    if (finalOut.bubbles.length === 0 && (effectiveLeveledUp !== null || finalOut.screen !== null)) {
      try {
        const rescueCompiled = compile({ ...turnCtx, followUp: plan?.followUp ? { unanswered: unansweredTurns, allowEmpty: false } : null });
        rescueCompiled.messages[rescueCompiled.messages.length - 1].content += "\n\nSend exactly one short bubble.";
        const rescue = await runReply({ compiled: rescueCompiled, companionId: c.id, userText, prevReply: undefined, quiet: coolOff || safetyMode, seed: userMsg?.id, allowEmpty: false, sanitizeCtx: { level, persona, latestMeId: userMsg?.id ?? -1, quotableIds: userMsgIds, effectsToday, screensToday, pinInLast30d: qa?.ignoreCaps ? false : (pins ?? []).length > 0, milestone, quiet: coolOff || safetyMode, cadence: cadenceCtx } });
        const rescued = sanitize({ ...finalOut, bubbles: rescue.out.bubbles }, { level, persona, latestMeId: userMsg?.id ?? -1, quotableIds: userMsgIds, effectsToday, screensToday, pinInLast30d: qa?.ignoreCaps ? false : (pins ?? []).length > 0, milestone, quiet: coolOff || safetyMode, cadence: cadenceCtx });
        if (!rescued.bubbles.length) throw new Error("no_bubbles");
        finalOut = { ...finalOut, bubbles: rescued.bubbles };
        console.info(JSON.stringify({ evt: "reply.followup_rescue", outcome: "bubble", companion: c.id }));
      } catch {
        finalOut = { ...finalOut, screen: null };
        console.info(JSON.stringify({ evt: "reply.followup_rescue", outcome: "dropped_screen", companion: c.id }));
      }
    }
    const bubbles = finalOut.bubbles.map((b, i) => ({ text: b.text, meta: bubbleMeta(finalOut, i, safe.safetyMeta) }));

    const { data: written, error } = await db.rpc("write_live_reply", {
      p: {
        companionId: c.id,
        userMessageId: userMsg?.id ?? null,
        reaction: finalOut.reaction,
        userSafety: safe.safetyMeta,
        bubbles,
        // write_live_reply also clears meta.regen from the answered message in the same write.
        trust: mode === "reply" && !regen ? trust : null,
        day: day ? { key: today, ...day } : null,
        safetyUntilMs: safe.safetyUntil,
        pausedReason: safe.paused ? "age_check" : null,
        events: safe.events,
      },
    });
    if (error) throw error;
    const result = written as { discarded: boolean; bubbles: { id: number; text: string; meta: MsgMeta; at: number }[] };
    if (result.discarded) return json({ error: "not_found" }, 404);
    // Written: the claim is settled. Only while it is still ours, so a newer message's claim keeps its time.
    await db.from("companions").update({ reply_claimed_at: null }).eq("id", c.id).eq("last_replied_msg", mode === "reply" ? (userMsg?.id ?? -1) : -1);

    // last_used_at for the facts the model just read (best effort).
    const usedIds = ((factRows ?? []) as { id: number }[]).map((f) => f.id);
    if (usedIds.length) await db.from("memory_facts").update({ last_used_at: new Date(now).toISOString() }).in("id", usedIds);

    return json({
      reaction: finalOut.reaction,
      screen: finalOut.screen,
      bubbles: result.bubbles,
      seenUpTo: mode === "reply" ? (plan?.seenUpTo ?? null) : null,
      trustLevel: shownLevel,
      deeperLevelAvailable: deeperLevelAvailable(trust.level, maxLevel),
      leveledUp: shownLeveledUp,
      resourceCard: safe.resourceCard,
      paused: safe.paused,
    });
  } catch (e) {
    // Never message text: the error's name and message (for the LLM client, the provider's error code and body).
    console.error(JSON.stringify({ evt: "reply.fail", name: (e as Error)?.name ?? "unknown", message: String((e as Error)?.message ?? e).slice(0, 400), status: (e as { status?: number })?.status ?? null, companion: c.id }));
    await release();
    return json({ error: "reply_failed" }, 502);
  }
}
