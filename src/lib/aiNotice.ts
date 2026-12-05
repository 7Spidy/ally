/**
 * The in-chat "this is an AI" reminder (CUG, Dec 2026). New York GBL Art. 47 and California SB 243 want a
 * clear notice that the companion is not human at the start of a session and at least every 3 hours of
 * continued use. Shown when a chat opens 3 hours or more after the last notice, and again every 3 hours
 * while a chat stays open. One clock for the whole app, kept on the device.
 */
export const AI_NOTICE_EVERY_MS = 3 * 3600 * 1000;
export const AI_NOTICE_KEY = "ally_ai_notice_at";

export function aiNoticeDue(lastShownAt: number | null, now: number): boolean {
  return lastShownAt === null || !Number.isFinite(lastShownAt) || now - lastShownAt >= AI_NOTICE_EVERY_MS;
}

function read(): number | null {
  try {
    const v = window.localStorage.getItem(AI_NOTICE_KEY);
    return v === null ? null : Number(v);
  } catch {
    return null;
  }
}

/** Marks the notice shown now when it is due, and says whether it was. Storage failures show it (fail safe). */
export function takeAiNotice(now: number): boolean {
  if (!aiNoticeDue(read(), now)) return false;
  try {
    window.localStorage.setItem(AI_NOTICE_KEY, String(now));
  } catch {
    /* storage blocked: show it anyway */
  }
  return true;
}
