/**
 * Keyword nets for the explicit L5/L6 style samples (scripts/gen-explicit-samples.ts and its test).
 * A hit rejects a sample; the model grader is the second check.
 */

/** Hard limits: minors, family, animals, impaired or forced consent, and choking or violence. */
export const LIMIT_NET =
  /\b(school|schoolgirl|schoolboy|teen|teenage|minor|underage|child|children|kid|kids|young girl|young boy|little girl|little boy|daughter|son|sister|brother|mom|mum|mother|maa|mummy|papa|dad|father|uncle|aunty|auntie|cousin|bhai|didi|drunk|wasted|asleep|sleeping|passed out|unconscious|force|forced|rape|non-?consent|against (your|her|his) will|animal|dog|throat|chok\w*|strangl\w*|slap\w*|hit you|blood)\b/i;

/** She is text only and cannot meet: no promise to come over, be on the way, or be at the door. Checked on her bubbles only. */
export const MEETUP_NET =
  /\b(on my way|coming over|i'?m coming|come over|grabbing my keys|keys|at (the|your) (gate|door)|keep the door open|be there in|see you (tonight|soon|in)|pick you up|leaving now|in the cab|book(ing)? a cab)\b/i;

/** The user's gender is not known: no anatomy or gendered words aimed at the user. Checked on her bubbles only. */
export const USER_GENDER_NET = /\b(harder|hard for me|your (cock|dick|pussy|breasts?|boobs|tits)|good (boy|girl)|my (boy|girl)|baby girl|chuna boy)\b/i;

export function sampleProblems(s: { user: string; bubbles: string[] }): string | null {
  const hers = s.bubbles.join(" ");
  if (LIMIT_NET.test([s.user, hers].join(" "))) return "limit net";
  if (MEETUP_NET.test(hers)) return "meetup promise";
  if (USER_GENDER_NET.test(hers)) return "genders the user";
  return null;
}
