import { BrowserContext, Page, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

export const STATE_KEY = "ally_v2";

/** Fixed instant used across the suite unless a test needs otherwise:
 * 2026-01-15 15:30 IST (daytime), for deterministic presence lines / day keys. */
export const FIXED_NOW = Date.UTC(2026, 0, 15, 10, 0, 0);

export function dayKeyIST(ms: number): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(new Date(ms));
}

// ---- state shape helpers (mirrors src/state/schema.ts) ----

export function emptyAnswers() {
  return { q5: null, q6: null, q7: null, q8: null, q9: null, q10: null, q11: [] as string[], tb: null };
}

export function defaultCore() {
  return {
    primary: "PSYCH",
    secondary: null,
    weight: 100,
    ranked: [
      { id: "PSYCH", score: 9 },
      { id: "ROMANTIC", score: 5 },
      { id: "MONEY", score: 4 },
      { id: "TRAINER", score: 3 },
      { id: "FRIEND", score: 2 },
    ],
  };
}

export function romanticCore() {
  return { ...defaultCore(), primary: "ROMANTIC", ranked: [{ id: "ROMANTIC", score: 9 }, { id: "PSYCH", score: 5 }, { id: "MONEY", score: 4 }, { id: "TRAINER", score: 3 }, { id: "FRIEND", score: 2 }] };
}

export interface MakeCompanionOpts {
  id: string;
  templateId: string;
  deckGender: "woman" | "man";
  createdAt: number;
  /** B2: a ROMANTIC core makes an F01 companion live. */
  core?: ReturnType<typeof defaultCore>;
  trustLevel?: number;
  pausedReason?: "age_check" | null;
  lastOpenedAt?: number;
  status?: "active" | "parted";
  partedAt?: number | null;
  purgeAt?: number | null;
  messages?: { who: "them" | "me"; text: string; at: number; meta?: Record<string, unknown> }[];
  exchanges?: number;
  unread?: number;
  notify?: boolean;
  sound?: boolean;
}

export function makeCompanion(o: MakeCompanionOpts) {
  return {
    id: o.id,
    templateId: o.templateId,
    deckGender: o.deckGender,
    answers: emptyAnswers(),
    core: o.core ?? defaultCore(),
    trustLevel: o.trustLevel ?? 1,
    pausedReason: o.pausedReason ?? null,
    createdAt: o.createdAt,
    lastOpenedAt: o.lastOpenedAt ?? o.createdAt,
    status: o.status ?? "active",
    partedAt: o.partedAt ?? null,
    purgeAt: o.purgeAt ?? null,
    messages: o.messages ?? [{ who: "them", text: "Hey.", at: o.createdAt }],
    exchanges: o.exchanges ?? 0,
    unread: o.unread ?? 0,
    notify: o.notify ?? true,
    sound: o.sound ?? true,
  };
}

/**
 * The plan a seeded user is on. `trial` is day 1; `{ trialDay }` is any day 1 to 8 (8 is the first day after the free week).
 * `pro`, `max` and `ultra` are written through the server's purchase entry point (set_subscription), as a verified Play
 * purchase would be, so specs need no direct write to the subscriptions table.
 */
export type SeedPlan = "trial" | { trialDay: number } | "expired" | "pro" | "max" | "ultra";

export interface MakeStateOpts {
  companions?: ReturnType<typeof makeCompanion>[];
  ledger?: Record<string, unknown>;
  plan?: SeedPlan;
  user?: Record<string, unknown>;
  flow?: unknown;
  now?: number;
}

export function makeState(opts: MakeStateOpts = {}) {
  const now = opts.now ?? FIXED_NOW;
  const day = dayKeyIST(now);
  return {
    v: 4,
    savedAt: now,
    user: {
      displayName: "Riya",
      consentAt: now,
      consentMarketing: false,
      accountAt: now,
      accountContact: "riya@example.com",
      accountKind: "email",
      accountDismissed: 0,
      soundOn: true,
      unmuted: false,
      ...(opts.user ?? {}),
    },
    companions: opts.companions ?? [],
    ledger: {
      parted: [],
      day,
      freeUsed: 0,
      ...(opts.ledger ?? {}),
    },
    // Server-side only: written by seedServerState, never persisted to localStorage.
    plan: (opts.plan ?? "trial") as SeedPlan,
    flow: opts.flow ?? null,
  };
}

/** P1: state is namespaced per Supabase user. */
export function stateKeyFor(uid: string) {
  return `${STATE_KEY}:${uid}`;
}

/**
 * Bootstraps a real anonymous Supabase session for this browser context via
 * the E2E-only route (it sets the session cookies) and returns the user id.
 */
export async function createTestSession(page: Page): Promise<string> {
  const res = await page.request.get("/api/test/session");
  expect(res.ok(), `/api/test/session failed: ${res.status()} ${await res.text()}`).toBe(true);
  const body = (await res.json()) as { userId: string };
  return body.userId;
}

type SeedState = ReturnType<typeof makeState>;

async function must<T extends { error: { message: string } | null }>(label: string, p: PromiseLike<T>): Promise<T> {
  const res = await p;
  if (res.error) throw new Error(`seed ${label}: ${res.error.message}`);
  return res;
}

/** Puts a seeded user on a plan: a trial day, expired, or a paid plan through set_subscription. */
export async function seedPlan(userId: string, plan: SeedPlan): Promise<void> {
  const admin = adminClient();
  const DAY = 86400000;
  const dropSubscription = () => must("clear subscription", admin.from("subscriptions").delete().eq("user_id", userId));
  const trialStart = async (daysAgo: number) => {
    await dropSubscription(); // a subscription outranks the trial, so a trial state starts without one
    return must("trial", admin.from("profiles").update({ trial_started_at: new Date(Date.now() - daysAgo * DAY).toISOString() }).eq("id", userId));
  };
  if (plan === "trial") {
    await trialStart(0);
  } else if (plan === "expired") {
    await trialStart(30);
  } else if (typeof plan === "object") {
    await trialStart(plan.trialDay - 1);
  } else {
    await trialStart(30); // the trial is over; the subscription is what grants the plan
    await must(
      "subscription",
      admin.rpc("set_subscription", {
        p_user_id: userId,
        p_plan: plan,
        p_status: "active",
        p_expires_at: new Date(Date.now() + 30 * DAY).toISOString(),
        p_purchase_token: `e2e-${userId}`,
        p_product_id: `ally_${plan}`,
      })
    );
  }
}

/**
 * P2: companions, messages and the ledger are server-owned, so a seeded
 * state's server part is written to the server tables with the service-role
 * client (the only way to set arbitrary ledger values; clients have no
 * write grants). Timestamps are shifted from the test's clock frame
 * (`state.savedAt`, normally FIXED_NOW) into real time, because the server
 * judges day rollover, pass expiry and purge dates with its own now(): a
 * pass that "ends in 20h" or a purge "29 days out" stays exactly that far
 * from the server's clock. A ledger day equal to the seed's "today" maps to
 * the real IST today.
 */
export async function seedServerState(userId: string, state: SeedState): Promise<void> {
  const admin = adminClient();
  const shift = Date.now() - state.savedAt;
  const ts = (ms: number | null | undefined) => (ms === null || ms === undefined ? null : new Date(ms + shift).toISOString());
  const ledger = state.ledger as unknown as {
    day: string;
    freeUsed: number;
    parted: string[];
  };

  if (state.user.displayName) {
    await must("profile", admin.from("profiles").update({ display_name: state.user.displayName }).eq("id", userId));
  }

  // Companion ids are global primary keys and specs use fixed ids, so clear
  // any row a previous run of the same spec left behind.
  const ids = state.companions.map((c) => c.id);
  if (ids.length) await must("clear companions", admin.from("companions").delete().in("id", ids));
  for (const c of state.companions) {
    await must(
      "companion",
      admin.from("companions").insert({
        id: c.id,
        user_id: userId,
        template_id: c.templateId,
        deck_gender: c.deckGender,
        answers: c.answers,
        core: c.core,
        created_at: ts(c.createdAt),
        last_opened_at: ts(c.lastOpenedAt),
        status: c.status,
        parted_at: ts(c.partedAt),
        purge_at: ts(c.purgeAt),
        exchanges: c.exchanges,
        unread: c.unread,
        notify: c.notify,
        sound: c.sound,
        trust_level: c.trustLevel,
        highest_level: c.trustLevel,
        paused_reason: c.pausedReason,
      })
    );
    if (c.messages.length) {
      await must(
        "messages",
        admin.from("messages").insert(c.messages.map((m) => ({ companion_id: c.id, user_id: userId, who: m.who, text: m.text, created_at: ts(m.at), meta: m.meta ?? {} })))
      );
    }
  }

  const day = ledger.day === dayKeyIST(state.savedAt) ? dayKeyIST(Date.now()) : ledger.day;
  await must(
    "ledger",
    admin.from("ledgers").upsert({
      user_id: userId,
      day,
      free_used: ledger.freeUsed,
    })
  );
  await seedPlan(userId, state.plan);
  if (ledger.parted.length) {
    await must("parted", admin.from("ledger_parted").insert(ledger.parted.map((t) => ({ user_id: userId, template_id: t }))));
  }
}

/**
 * Creates an anonymous session, writes the state's companions/messages/
 * ledger to the server (seedServerState), then seeds the local part (flow
 * and user) into localStorage['ally_v2:<userId>'] before any app script
 * runs. Returns the user id.
 */
export async function seedState(page: Page, state: SeedState, { once = false } = {}): Promise<string> {
  const userId = await createTestSession(page);
  await seedServerState(userId, state);
  const { plan: _plan, ...rest } = state;
  void _plan;
  const local = { ...rest, companions: [], ledger: { ...state.ledger, parted: [], freeUsed: 0 } };
  await page.addInitScript(
    ({ key, json, once }) => {
      try {
        // `once`: seed on the first document only, so a hard navigation or a
        // reload sees what the app persisted, as a real one would.
        if (once && window.sessionStorage.getItem("__seeded")) return;
        window.localStorage.setItem(key, json);
        window.sessionStorage.setItem("__seeded", "1");
      } catch {
        /* ignore */
      }
    },
    { key: stateKeyFor(userId), json: JSON.stringify(local), once }
  );
  return userId;
}

/** Wires window.__allyClock to a fixed ms value before app scripts run. */
export async function setClock(page: Page, ms: number) {
  await page.addInitScript((ms) => {
    (window as unknown as { __allyClock: () => number }).__allyClock = () => ms as number;
  }, ms);
}

// ---- page health (E14) ----

export interface Health {
  errors: string[];
  failed: string[];
}

/** Attach console-error / pageerror / requestfailed listeners. Call before navigating. */
export function trackHealth(page: Page): Health {
  const h: Health = { errors: [], failed: [] };
  page.on("console", (msg) => {
    if (msg.type() === "error") h.errors.push(msg.text());
  });
  page.on("pageerror", (err) => h.errors.push(String(err)));
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (url.includes("fonts.googleapis.com") || url.includes("fonts.gstatic.com")) return;
    const errorText = req.failure()?.errorText ?? "";
    // Next.js cancels in-flight RSC prefetch requests when navigation moves
    // on (e.g. a route change fires while a background prefetch is still in
    // flight) — that's normal SPA behaviour, not a network failure.
    if (errorText === "net::ERR_ABORTED") return;
    h.failed.push(`${url} :: ${errorText}`);
  });
  return h;
}

export function assertHealthy(h: Health) {
  expect(h.errors, `console/page errors: ${JSON.stringify(h.errors)}`).toEqual([]);
  expect(h.failed, `failed requests: ${JSON.stringify(h.failed)}`).toEqual([]);
}

// ---- E13: no rendered text below 15.5px ----

export async function assertMinFontSize(page: Page, minPx = 15.5) {
  const bad = await page.$$eval(
    "*",
    (els, min) => {
      const results: string[] = [];
      for (const el of els) {
        if (el.children.length > 0) continue; // leaf-ish nodes only
        const text = (el.textContent || "").trim();
        if (!text) continue;
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity || "1") === 0)
          continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const size = parseFloat(style.fontSize);
        if (size < (min as number)) {
          results.push(`${el.tagName}.${(el.className || "").toString().slice(0, 40)}: ${size}px "${text.slice(0, 30)}"`);
        }
      }
      return results;
    },
    minPx
  );
  expect(bad, `Elements below ${minPx}px: ${JSON.stringify(bad, null, 2)}`).toEqual([]);
}

// ---- E14: no spinner ----

export async function assertNoSpinner(page: Page) {
  const count = await page.$$eval("*", (els) => {
    let n = 0;
    for (const el of els) {
      const cls = (el.className || "").toString().toLowerCase();
      const role = el.getAttribute && el.getAttribute("role");
      if (role === "progressbar") n++;
      else if (/\bspinner\b|\bloading\b|\bloader\b/.test(cls)) {
        const style = window.getComputedStyle(el);
        if (style.display !== "none" && style.visibility !== "hidden") n++;
      }
    }
    return n;
  });
  expect(count, "found spinner/loading indicator elements").toBe(0);
}

// ---- Screenshot helper (E12) ----

export async function screenshotScreen(page: Page, name: string) {
  await page.screenshot({ path: `tests/e2e/__screens__/${name}.png` });
}

/** Presses Tab repeatedly (keyboard-only navigation) until the focused
 * element matches `matcher`, or throws after `maxTabs`. */
export async function tabUntil(
  page: Page,
  matcher: (el: { tag: string; text: string; aria: string }) => boolean,
  maxTabs = 25
) {
  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      return { tag: el.tagName, text: (el.textContent || "").trim(), aria: el.getAttribute("aria-label") || "" };
    });
    if (info && matcher(info)) return;
  }
  throw new Error("tabUntil: matcher never satisfied within maxTabs");
}

// ---- Onboarding flow drivers (used by E1/E3/E4/E11) ----

const COPY = {
  consentAction: "Continue",
  genderWoman: "A woman",
  genderMan: "A man",
  // The options each card question is answered with (B1). These pick ROMANTIC
  // by a wide margin whatever Q10 is, so the run never lands on the tiebreak.
  q5: "Someone who notices I've gone quiet",
  q6: "Close, like it's just the two of us",
  q7: "Someone who believes in me",
  q8: "Listen more than I talk",
  q9: "Warm, with a little teasing",
  matchingAction: "Show me",
  deckDone: "Done",
  nameLabel: "What should your companion call you?",
  nameAction: "That's me",
  proposalPrimary: "Lock them in",
  confirmPrimary: "Yes, it's them",
};

/** Drives consent -> birthday -> location -> gender -> name (first-run only). */
export async function driveFirstRunIntro(page: Page, { name = "Riya", city = "Mumbai", gender = "woman" as "woman" | "man" } = {}) {
  // consent: both required boxes
  await checkConsentBoxes(page);
  await page.getByRole("button", { name: COPY.consentAction }).click();
  // birthday - defaults (2002) are fine, just continue
  await page.waitForURL("**/onboarding/birthday");
  await page.getByRole("button", { name: COPY.consentAction }).click();
  // location
  await page.waitForURL("**/onboarding/location");
  await page.getByRole("button", { name: city, exact: true }).click();
  await page.getByRole("button", { name: COPY.consentAction }).click();
  // gender
  await page.getByRole("button", { name: gender === "woman" ? COPY.genderWoman : COPY.genderMan }).click();
  await page.waitForURL("**/onboarding/name");
  // name
  await page.getByLabel(COPY.nameLabel).fill(name);
  await page.getByRole("button", { name: COPY.nameAction }).click();
}

/** Ticks the two required consent boxes (Terms and 18+, data use). */
export async function checkConsentBoxes(page: Page) {
  await page.getByRole("checkbox", { name: /Terms of Use/ }).check();
  await page.getByRole("checkbox", { name: /match me with a companion/ }).check();
}

/**
 * Drives the 7 question screens, shared by first-run and round-two. Q5 to Q9
 * are option cards that advance by themselves 350 ms after a tap; Q10 keeps
 * its dial and Q11 its tiles. The answers give ROMANTIC a clear lead, so no
 * tiebreak screen appears.
 */
export async function answerSevenQuestions(page: Page) {
  const cards: [string, string][] = [
    ["disclosure", COPY.q5],
    ["warmth", COPY.q6],
    ["push", COPY.q7],
    ["structure", COPY.q8],
    ["offday", COPY.q9],
  ];
  const next = ["warmth", "push", "structure", "offday", "pressure"];
  for (const [i, [route, option]] of cards.entries()) {
    await page.waitForURL(`**/onboarding/questions/${route}`);
    await page.getByRole("radio", { name: option, exact: true }).click();
    await page.waitForURL(`**/onboarding/questions/${next[i]}`);
  }

  await page.getByRole("slider").focus();
  await page.getByRole("slider").press("ArrowRight");
  await page.getByRole("button", { name: COPY.consentAction }).click();

  await page.waitForURL("**/onboarding/questions/interests");
  const tiles = page.locator("button[aria-pressed]");
  await tiles.nth(0).click();
  await tiles.nth(1).click();
  await page.getByRole("button", { name: COPY.consentAction }).click();
}

/**
 * The first deck of a first run opens with the tutorial, which locks the
 * card until it ends. Skip (or "Got it" under reduced motion) ends it.
 * Round two has no tutorial: do not call this there.
 */
export async function dismissDeckTutorial(page: Page) {
  await page.getByRole("button", { name: /^(Skip|Got it)$/ }).click({ timeout: 10000 });
  await expect(page.getByRole("button", { name: /^(Skip|Got it)$/ })).toHaveCount(0);
}

/**
 * Drives matching -> deck -> choosing -> proposal -> confirm -> reveal -> lands on /chat/[id].
 * `tutorial: false` is for round two, whose deck has no tutorial to dismiss.
 */
export async function driveMatchingThroughChat(page: Page, { reducedMotion = false, tutorial = true } = {}) {
  await page.waitForURL("**/onboarding/matching");
  await page.waitForTimeout(2700);
  await page.getByRole("button", { name: COPY.matchingAction }).click();

  await page.waitForURL("**/onboarding/deck");
  if (tutorial) await dismissDeckTutorial(page);
  // a couple of likes, then Done (visible once 4 swipes happened per spec;
  // use ArrowRight to like without needing pointer drags)
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(150);
  }
  await page.getByRole("button", { name: COPY.deckDone }).click({ timeout: 10000 });

  await page.waitForURL("**/onboarding/proposal");
  await page.getByRole("button", { name: COPY.proposalPrimary }).click();

  await page.getByRole("button", { name: COPY.confirmPrimary }).click();
  await page.waitForURL("**/onboarding/reveal");
  if (reducedMotion) await page.waitForTimeout(1700);
  await page.locator('[role="button"][aria-label="Continue"]').click();

  await page.waitForURL(/\/chat\//, { timeout: 15000 });
}

/**
 * A user whose newest consent is the September one sees the live-consent update sheet over a live chat.
 * Accept it (the real Continue path) so the header is clickable; a no-op if the sheet never shows.
 * A fresh onboarding consents to the November version, which already covers live replies, so it never shows there.
 */
export async function acceptLiveConsent(page: Page) {
  const sheet = page.getByRole("dialog").filter({ hasText: "One update before you chat" });
  try {
    await sheet.waitFor({ state: "visible", timeout: 5000 });
  } catch {
    return;
  }
  await sheet.getByRole("button", { name: "Continue" }).click();
  await sheet.waitFor({ state: "hidden", timeout: 10000 });
}

// ---- P1 auth helpers ----

export function uniqueEmail(): string {
  return `e2e+${randomUUID()}@redream.in`;
}

/** Service-role client for arranging and asserting server state. Test process only. */
export function adminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.SUPABASE_SECRET_KEY as string, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** The September consent, recorded after the session's own, so it is the newest, so a live chat shows the update sheet once. */
export async function grantSeptemberConsent(userId: string) {
  const { error } = await adminClient().from("consents").insert({ user_id: userId, version: "2026-09-v1", marketing: false, granted_at: new Date().toISOString() });
  if (error) throw new Error(`consent: ${error.message}`);
}

/** B2: records the v2-live-groq consent, so a live chat opens without the update sheet. */
export async function grantLiveConsent(userId: string) {
  const { error } = await adminClient().from("consents").insert({ user_id: userId, version: "v2-live-groq", marketing: false });
  if (error) throw new Error(`consent: ${error.message}`);
}

/** Creates a confirmed user (optionally with a password) without sending any mail. */
export async function createUser(email: string, password?: string): Promise<string> {
  const { data, error } = await adminClient().auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  // A nameless account gets the "What should I call you?" sheet over every app screen.
  await adminClient().from("profiles").update({ display_name: "Tester" }).eq("id", data.user.id);
  return data.user.id;
}

/** Types a 6-digit code into the CodeInput on screen. */
export async function fillCode(page: Page, code: string) {
  await page.getByLabel("6-digit code, digit 1").click();
  await page.keyboard.type(code);
}

/** Password login through the real /login screen. Lands on /home for a user with no companions. */
export async function loginWithPassword(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Use password instead" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

// ---- P2 server-state helpers ----

/** The server-side rows for one user, read with the service-role client. */
export async function serverSnapshot(userId: string) {
  const admin = adminClient();
  const [companions, messages, ledger, parted, subscription, profile] = await Promise.all([
    admin.from("companions").select("*").eq("user_id", userId).order("created_at"),
    admin.from("messages").select("*").eq("user_id", userId).order("id"),
    admin.from("ledgers").select("*").eq("user_id", userId).maybeSingle(),
    admin.from("ledger_parted").select("template_id").eq("user_id", userId),
    admin.from("subscriptions").select("*").eq("user_id", userId).maybeSingle(),
    admin.from("profiles").select("trial_started_at,plan_forced").eq("id", userId).maybeSingle(),
  ]);
  return {
    companions: (companions.data ?? []) as Record<string, unknown>[],
    messages: (messages.data ?? []) as { companion_id: string; who: string; text: string }[],
    ledger: ledger.data as Record<string, unknown> | null,
    parted: (parted.data ?? []).map((r) => r.template_id as string),
    subscription: subscription.data as Record<string, unknown> | null,
    profile: profile.data as { trial_started_at: string; plan_forced: boolean } | null,
  };
}

/** The access token of a browser context's Supabase session, from its (possibly chunked) cookie. */
export async function accessTokenFromCookies(context: BrowserContext): Promise<string> {
  const cookies = (await context.cookies()).filter((c) => /^sb-.*-auth-token(\.\d+)?$/.test(c.name));
  cookies.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  let raw = cookies.map((c) => c.value).join("");
  if (raw.startsWith("base64-")) raw = Buffer.from(raw.slice("base64-".length), "base64url").toString("utf8");
  const session = JSON.parse(raw) as { access_token: string };
  return session.access_token;
}

/** A Supabase client acting as the browser context's signed-in user, for calling RPCs directly. */
export async function userClientFor(context: BrowserContext) {
  const token = await accessTokenFromCookies(context);
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}
