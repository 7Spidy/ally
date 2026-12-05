/**
 * Shared route/step bookkeeping for the onboarding area. `ORDER` is the
 * first-run screen sequence (PRD flow order); back targets for a first-run
 * screen are simply "the previous entry in this list" per spec §9.1.
 * Round-two screens never use this table for back — they always show an X
 * that opens the leave sheet instead (handled in layout.tsx).
 */

export const ORDER = [
  "consent",
  "birthday",
  "location",
  "gender",
  "name",
  "questions/disclosure",
  "questions/warmth",
  "questions/push",
  "questions/structure",
  "questions/offday",
  "questions/pressure",
  "questions/interests",
  "questions/tiebreak",
  "matching",
  "deck",
  "choosing",
  "proposal",
  "reveal",
] as const;

export type Step = (typeof ORDER)[number];

export const STEP_TO_PATH: Record<Step, string> = {
  consent: "/onboarding/consent",
  location: "/onboarding/location",
  gender: "/onboarding/gender",
  name: "/onboarding/name",
  birthday: "/onboarding/birthday",
  "questions/disclosure": "/onboarding/questions/disclosure",
  "questions/warmth": "/onboarding/questions/warmth",
  "questions/push": "/onboarding/questions/push",
  "questions/structure": "/onboarding/questions/structure",
  "questions/offday": "/onboarding/questions/offday",
  "questions/pressure": "/onboarding/questions/pressure",
  "questions/interests": "/onboarding/questions/interests",
  "questions/tiebreak": "/onboarding/questions/tiebreak",
  matching: "/onboarding/matching",
  deck: "/onboarding/deck",
  choosing: "/onboarding/choosing",
  proposal: "/onboarding/proposal",
  reveal: "/onboarding/reveal",
};

/**
 * The seven question steps, in order — used for the Q5-Q11 progress rule.
 * The conditional tiebreak screen is deliberately not one of them.
 */
export const QUESTION_STEPS: Step[] = [
  "questions/disclosure",
  "questions/warmth",
  "questions/push",
  "questions/structure",
  "questions/offday",
  "questions/pressure",
  "questions/interests",
];

/** Screens that never show a back/X control (first entry, or tap-to-continue screens). */
export const NO_BACK_STEPS: Set<Step> = new Set(["consent", "reveal", "choosing"]);

export function stepFromPathname(pathname: string): Step | null {
  const seg = pathname.replace(/^\/onboarding\//, "");
  return (ORDER as readonly string[]).includes(seg) ? (seg as Step) : null;
}

/** `tiebreakWon` is `answers.tb !== null`: matching only steps back into the tiebreak if one was played. */
export function backTargetFor(step: Step, tiebreakWon = false): string | null {
  const idx = ORDER.indexOf(step);
  if (idx <= 0) return null;
  if (step === "matching" && !tiebreakWon) return STEP_TO_PATH["questions/interests"];
  return STEP_TO_PATH[ORDER[idx - 1]];
}

/**
 * The three-part progress bar shown across onboarding (CUG, Dec 2026): about you, what you're like, meet them.
 * Consent and reveal show no bar. The tiebreak fills the second part like the last question.
 */
export const STAGES: Step[][] = [
  ["birthday", "location", "gender", "name"],
  [...QUESTION_STEPS, "questions/tiebreak"],
  ["matching", "deck", "choosing", "proposal"],
];
export const STAGE_LABELS = ["About you", "What you're like", "Meet them"] as const;

/** Fill (0 to 1) of each of the three parts at this step, or null when the step shows no bar. */
export function stageFill(step: Step): number[] | null {
  const s = STAGES.findIndex((list) => list.includes(step));
  if (s < 0) return null;
  const list = s === 1 ? QUESTION_STEPS : STAGES[s];
  const i = step === "questions/tiebreak" ? list.length - 1 : list.indexOf(step);
  return STAGES.map((_, k) => (k < s ? 1 : k > s ? 0 : (i + 1) / list.length));
}
