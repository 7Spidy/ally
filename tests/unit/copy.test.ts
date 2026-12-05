import { describe, it, expect } from "vitest";
import { COPY, OPENERS, PRESENCE, REPLIES, openerFor, replyFor } from "@/lib/copy";

// Recursively collects every string leaf in an object/array tree.
function collectStrings(node: unknown, out: string[] = []): string[] {
  if (typeof node === "string") {
    out.push(node);
  } else if (Array.isArray(node)) {
    for (const v of node) collectStrings(v, out);
  } else if (node && typeof node === "object") {
    for (const v of Object.values(node)) collectStrings(v, out);
  }
  return out;
}

describe("copy", () => {
  // 44. Every §6 string appears verbatim in COPY. Transcribed directly from
  // claude_change_spec.md §6 (not from copy.ts, to avoid a tautological
  // check) — matched against COPY's actual tokens (`{a}`/`{b}` lower-case,
  // as copy.ts spells them; the spec table's markdown renders them
  // `{A}`/`{B}` but that's a table-formatting artifact of the same tokens).
  it("44. every §6 string appears verbatim somewhere in COPY", () => {
    const all = collectStrings(COPY);
    const expected = [
      "{n} left today",
      "Free trial, {n} days left",
      "Free trial, 1 day left",
      "Free trial, last day",
      "That's five",
      "Five Allys is the most Ally keeps at once. Part ways with one to make room for someone new.",
      "Choose a plan",
      "Out of chats for today. Choose a plan to keep going.",
      "Your free week is over. Choose a plan.",
      "You have reached today's fair-use limit. It resets at midnight.",
      "This Ally is paused on your current plan.",
      "There is a deeper level with {name}.",
      "No active plan",
      "{n} days left of your free week.",
      "Subscribe now and your Ally never has to wait.",
      "You have {n} chats left today.",
      "Pick a plan to keep the conversation going.",
      "Your free week is over.",
      "Pick a plan to keep talking to your Ally. Your chats are saved.",
      "Room for another Ally.",
      "Meet someone new without leaving the Ally you already have.",
      "There is a deeper level.",
      "Ultra unlocks the closest level of every bond, with every Ally.",
      "Choose your plan.",
      "Switch or cancel any time from Google Play.",
      "Day {day} of {total}, free trial",
      "{n} of {total} trial chats left today",
      "For daily talkers",
      "Unlimited chats",
      "1 Ally",
      "Room for 3 Allys",
      "Everything in Pro",
      "2 more Allys, each with their own memory",
      "The full experience",
      "Everything in Max",
      "2 more Allys, 5 in all",
      "Every level except the deepest",
      "The deepest level with every Ally",
      "Continue with {tier}, {price} a month",
      "Current plan",
      "Switch to {tier}",
      "Get Ally on Google Play",
      "Maybe later",
      "Read your chats",
      "Restore purchase",
      "Manage in Google Play",
      "Your plan",
      "Billed monthly by Google Play. Prices include GST. Cancel any time in the Play Store. Fair use applies to unlimited chats.",
      "Payment did not go through. Try again.",
      "{n} new",
      "Meet someone new",
      "A few questions, a new face. They won't know about each other.",
      "A few questions, a new face.",
      "Start",
      "You've met everyone",
      "There are no new faces left to meet.",
      "Someone new",
      "The same questions as last time, minus the ones about you. Answer as you are now. Then a new set of faces.",
      "{a} won't know. Nothing you tell one companion ever reaches another.",
      "{a} and {b} won't know. Nothing you tell one companion ever reaches another.",
      "Not now",
      "Things may have changed since last time",
      "No new faces left here",
      "Leave?",
      "Your answers won't be saved.",
      "Keep going",
      "Leave",
      "Since you left",
      "1 free message left today",
      "Switch to",
      "Here now",
      "Home",
      "Profile",
      "Switch companion",
      "Pinned messages",
      "Nothing pinned yet.",
      "Jump to latest",
      "Today",
      "Yesterday",
      "Loading earlier messages",
      "Where you are",
      "What {persona} remembers",
      "Nothing yet. This fills in as you talk.",
      "One update before you chat",
      "Your companion's replies are written by an AI model. They remember key things you tell them, so conversations carry over.",
      "{persona}'s replies are written by an AI model. {persona} remembers key things you tell {obj}, so conversations carry over. You can see and delete what {persona} remembers on the profile, or delete everything in Settings.",
      "Together since",
      "Notifications",
      "Message sound",
      "Part ways with {persona}",
      "Part ways with {persona}?",
      "Your chats with {obj} are deleted after 30 days. You won't be able to choose {obj} again, and this can't be undone.",
      "Type {persona} to confirm",
      "Keep {persona}",
      "Part ways",
      "Settings",
      "You",
      "Companions",
      "Plan",
      "Name",
      "Signed in with",
      "Email",
      "Privacy and data",
      "How Ally works",
      "Ally is an AI. Every character here is fictional.",
      "Download my data",
      "Delete everything",
      "Delete everything?",
      "Your companions, chats and answers are deleted for good. This can't be undone.",
      "Keep my data",
      "You picked their face. The way they talk came from your answers.",
      "The questions at the start shaped how quickly they open up, how hard they push and how they handle a bad day. That doesn't change later.",
      "Each companion is separate. Nothing you tell one reaches another.",
      "None of them are real people. Ally is an AI and every character is fictional.",
      "You can download or delete your answers any time in Privacy and data.",
    ];
    const missing = expected.filter((s) => !all.includes(s));
    expect(missing, `missing strings: ${JSON.stringify(missing)}`).toEqual([]);
  });

  // 45. No user-visible string contains a core id, `%`, `score`, `level`, or
  // `2000`. Checked over COPY only — REPLIES/OPENERS are template strings
  // with `{name}` tokens but were double-checked below too, since they are
  // also user-visible (chat bubble text) even though excluded by the spec's
  // literal wording ("not over REPLIES/OPENERS").
  // The five ids are ordinary English words in places ("Money and work",
  // "friend"), so an id is only a leak when it appears as the uppercase token.
  // The rest of the banned list is checked case-insensitively, as before.
  const CORE_IDS = ["ROMANTIC", "PSYCH", "MONEY", "TRAINER", "FRIEND"];
  const OLD_CORE_IDS = ["KIAAN", "MEHER", "ANANYA", "VEER", "PRIYA", "ANAY"];
  const banned = ["%", "score", "level", "2000"];

  // The plans copy has to say "deeper level" (the spec's own wording). It never carries a number or "L6".
  // "Every level except the deepest" is the Pro feature line (T2).
  const DEEPER_LEVEL = /\b(deeper|deepest|closest) level\b|\bevery level except the deepest\b/i;

  function expectNoLeak(label: string, strings: string[]) {
    for (const s of strings) {
      for (const id of [...CORE_IDS, ...OLD_CORE_IDS]) {
        expect(s.includes(id), `${label}: "${s}" must not contain the core id ${id}`).toBe(false);
      }
      for (const b of banned) {
        if (b === "level" && DEEPER_LEVEL.test(s)) {
          expect(/\bL\d\b|level \d/i.test(s), `${label}: "${s}" must not name a level number`).toBe(false);
          continue;
        }
        expect(s.toUpperCase().includes(b.toUpperCase()), `${label}: "${s}" must not contain "${b}"`).toBe(false);
      }
    }
  }

  it("45. no user-visible string in COPY contains a core id, %, score, level, or 2000", () => {
    expectNoLeak("COPY", collectStrings(COPY));
  });

  it("45b. REPLIES and OPENERS templates likewise never leak a core id / % / score / level / 2000", () => {
    expectNoLeak("REPLIES", collectStrings(REPLIES));
    expectNoLeak("OPENERS", collectStrings(OPENERS));
  });

  it("47. no COPY string contains an em dash (P1 D15), and phone copy is gone", () => {
    const all = collectStrings(COPY);
    for (const s of all) {
      expect(s.includes("—"), `"${s}" must not contain an em dash`).toBe(false);
      expect(/phone/i.test(s), `"${s}" must not mention a phone`).toBe(false);
    }
  });

  it("47b. no COPY string contains an exclamation mark, and Home left the chat overflow", () => {
    for (const s of collectStrings(COPY)) {
      expect(s.includes("!"), `"${s}" must not contain an exclamation mark`).toBe(false);
    }
    expect("overflowHome" in COPY.chat).toBe(false);
  });

  it("47c. U1: the new keys are present with the exact copy", () => {
    expect(COPY.chat.overflowSwitch).toBe("Switch companion");
    expect(COPY.chat.overflowPins).toBe("Pinned messages");
    expect(COPY.chat.pinsEmpty).toBe("Nothing pinned yet.");
    expect(COPY.chat.jumpLatest).toBe("Jump to latest");
    expect(COPY.chat.today).toBe("Today");
    expect(COPY.chat.yesterday).toBe("Yesterday");
    expect(COPY.chat.loadingOlder).toBe("Loading earlier messages");
    expect(COPY.profile.stage).toBe("Where you are");
    expect(COPY.profile.remembers).toBe("What {persona} remembers");
    expect(COPY.profile.remembersEmpty).toBe("Nothing yet. This fills in as you talk.");
    expect(COPY.profile.forget).toBe("Delete");
    expect(Object.values(COPY.profile.categories)).toEqual(["People", "Work", "Routine", "Dates", "Tastes", "Jokes", "Promises", "Other"]);
    expect(COPY.consent.live).toContain("written by an AI model");
    expect(COPY.live.consentHeading).toBe("One update before you chat");
    expect(COPY.live.consentBody).toContain("{persona}'s replies are written by an AI model.");
    expect(COPY.live.consentBody).toContain("{obj}");
    expect(COPY.deleteSheet.body).toBe("Your companions, chats and answers are deleted for good. This can't be undone.");
    expect(COPY.how.body[1]).toBe("The questions at the start shaped how quickly they open up, how hard they push and how they handle a bad day. That doesn't change later.");
  });

  it("47d. U1: the notification copy is in COPY, with the reminder variants", () => {
    expect(COPY.notifications.midday.titleNamed).toContain("{name}");
    expect(COPY.notifications.evening.bodyNone.length).toBeGreaterThan(0);
    expect(COPY.notifications.testMidday).toContain("Midday");
    expect(COPY.notifications.testEvening).toContain("Evening");
  });

  it("48. every P1 auth string appears verbatim in COPY", () => {
    const all = collectStrings(COPY);
    const expected = [
      "Couldn't reach Ally. Check your connection and try again.",
      "Too many tries. Wait a minute and try again.",
      "That code didn't work. Check it or ask for a new one.",
      "That code has expired. Ask for a new one.",
      "We couldn't confirm you're human. Try again.",
      "Logging in will leave your unfinished setup behind. Continue?",
      "6-digit code",
      "Resend in {s}s",
      "Resend code",
      "Already have an account? Log in",
      "Send code",
      "We've sent a 6-digit code to {email}. It's valid for 10 minutes.",
      "This email already has an account. Log in and {persona} comes with you.",
      "Log in",
      "Use another email",
      "Want a password too?",
      "You can always log in with a code instead.",
      "Save password",
      "Skip for now",
      "Welcome back",
      "Use password instead",
      "Use a code instead",
      "Password",
      "Forgot password?",
      "If an account exists for {email}, we've sent a code. It's valid for 10 minutes.",
      "Email or password is incorrect.",
      "That link didn't work. Ask for a new code instead.",
      "Reset your password",
      "New password",
      "At least 8 characters",
      "Update password",
      "Password updated. You're logged in.",
      "Account",
      "Not saved yet",
      "Save your account",
      "Set password",
      "Change password",
      "Log out",
      "Log out everywhere",
      "This logs you out on every device, including this one.",
      "Delete account",
      "This permanently deletes your account and everything in it. Type DELETE to continue.",
      "We've sent a code to {email} to confirm.",
    ];
    const missing = expected.filter((s) => !all.includes(s));
    expect(missing, `missing strings: ${JSON.stringify(missing)}`).toEqual([]);
  });

  it("46. PRESENCE has 32 ids x 2 non-empty strings; each REPLIES pool (five cores) has exactly 4 entries", () => {
    const ids = Object.keys(PRESENCE);
    expect(ids.length).toBe(32);
    for (const id of ids) {
      const entry = PRESENCE[id];
      expect(entry.day.length, `${id}.day`).toBeGreaterThan(0);
      expect(entry.night.length, `${id}.night`).toBeGreaterThan(0);
    }
    // 16 F-ids, 16 M-ids
    expect(ids.filter((id) => id.startsWith("F")).length).toBe(16);
    expect(ids.filter((id) => id.startsWith("M")).length).toBe(16);

    const cores = Object.keys(REPLIES) as (keyof typeof REPLIES)[];
    expect(cores.length).toBe(5);
    for (const core of cores) {
      expect(REPLIES[core].length, core).toBe(4);
      for (const r of REPLIES[core]) expect(r.length, `${core} reply`).toBeGreaterThan(0);
    }
  });

  it("49. B1: OPENERS and REPLIES are keyed by exactly the five new core ids, with all six pressures", () => {
    const ids = ["FRIEND", "MONEY", "PSYCH", "ROMANTIC", "TRAINER"];
    expect(Object.keys(OPENERS).sort()).toEqual(ids);
    expect(Object.keys(REPLIES).sort()).toEqual(ids);
    for (const id of ids) {
      expect(Object.keys(OPENERS[id as keyof typeof OPENERS]).sort()).toEqual(["alone", "change", "head", "health", "money", "notgood"]);
    }
    expect(openerFor("PSYCH", "head", "Sam")).toContain("Sam");
    expect(replyFor("TRAINER", 5)).toBe(REPLIES.TRAINER[0]);
  });

  it("50. B1: the card questions and the tiebreaker carry the exact spec copy", () => {
    expect(COPY.q5).toEqual({
      question: "After a rough day, what helps most?",
      questionNamed: "{name}, after a rough day, what helps most?",
      options: ["Someone who notices I've gone quiet", "Talking it through until it makes sense", "Being made to laugh about it", "Being told what to do next"],
    });
    expect(COPY.q6).toEqual({
      question: "The best conversations feel…",
      options: ["Clear, like I finally get it", "Easy, like we could talk about nothing", "Useful, like something got sorted", "Close, like it's just the two of us"],
    });
    expect(COPY.q7).toEqual({
      question: "When you're stuck, what actually gets you moving?",
      options: ["Someone who won't let it go", "Someone who believes in me", "Someone patient", "Someone who makes it fun"],
    });
    expect(COPY.q8).toEqual({
      question: "With someone new, I usually…",
      options: ["Open up fast if the vibe is right", "Get straight to the point", "Take my time, trust gets earned", "Listen more than I talk"],
    });
    expect(COPY.q9).toEqual({
      question: "I'd like my companion's messages to be…",
      options: ["Warm, with a little teasing", "Chaotic, with memes and bad jokes", "Thoughtful, with good questions", "Short and to the point"],
    });
    for (const q of [COPY.q5, COPY.q6, COPY.q7, COPY.q8, COPY.q9]) expect(q.options.length).toBe(4);
    expect(COPY.tiebreak.question).toBe("It's eleven at night and it's been a rough day. Which message would you rather get?");
    expect(COPY.tiebreak.lines).toEqual({
      ROMANTIC: "you went quiet today. i noticed. tell me the part you didn't say.",
      PSYCH: "Let's slow it down. What's the thought that keeps coming back?",
      FRIEND: "okay. emergency snacks and a terrible movie. then you tell me everything",
      MONEY: "Right. List what's actually urgent. We'll sort the rest tomorrow.",
      TRAINER: "Water. Shoes on. Ten-minute walk. Then we talk.",
    });
    expect(COPY.tutorial.keep).toBe("Swipe right to keep");
    expect(COPY.tutorial.pass).toBe("Swipe left to pass");
  });
});
