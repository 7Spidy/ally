"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { useAlly } from "@/state/useAlly";
import { useSheet } from "@/state/useSheet";
import { NO_BACK_STEPS, ORDER, STAGE_LABELS, backTargetFor, stageFill, stepFromPathname } from "./_lib/steps";
import { OnboardingToastProvider } from "./_lib/Toast";
import styles from "./layout.module.css";

const BACK_ICON = (
  <svg viewBox="0 0 24 24">
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
const X_ICON = (
  <svg viewBox="0 0 24 24">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

/** Marks the history entry that sits on top of the current onboarding screen and absorbs a back press. */
const GUARD = "__allyOnboardingGuard";
/** A second back press inside this window is swallowed: the first one's screen change is still landing. */
export const BACK_DEBOUNCE_MS = 400;

/**
 * Phone-chrome wrapper shared by every /onboarding/* route: the progress
 * rule, and back/X handling per spec §9.1.
 *
 * Back handling (CUG fix, Dec 2026). Every onboarding move, forward or back,
 * is a `router.replace`, so the flow never builds its own history. One guard
 * entry, a copy of the current entry, sits on top. A hardware or browser back
 * pops the guard; the capture-phase listener below stops Next from acting on
 * that pop, re-arms the guard, and runs the same "previous step" as the
 * on-screen arrow. Before this, the browser went back one entry and the app
 * then pushed its own target too, so each press made two moves that often
 * disagreed and users were sent forward or skipped steps.
 * On Consent, the first screen, back closes the Android app and does nothing on the web.
 * Only acts when the sheet stack is empty: SheetProvider owns popstate while a sheet is open.
 */
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, dispatch } = useAlly();
  const { openSheet, stack } = useSheet();

  const step = stepFromPathname(pathname);
  const isRound2 = state.flow?.kind === "round2";

  // Keep flow.step in sync with the actual route, for boot-resume.
  useEffect(() => {
    if (step && state.flow && state.flow.step !== step) {
      dispatch({ type: "SET_FLOW_STEP", step });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Flows saved before the city became mandatory may lack one.
  useEffect(() => {
    const f = state.flow;
    if (!step || !f || f.kind !== "first") return;
    if (ORDER.indexOf(step) > ORDER.indexOf("birthday") && !f.dob) {
      // Flows started before the birthday moved to right after consent (Dec 2026) may reach later screens without one.
      router.replace("/onboarding/birthday");
    } else if (ORDER.indexOf(step) > ORDER.indexOf("location") && !f.cityRaw.trim()) {
      router.replace("/onboarding/location");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, state.flow?.cityRaw, state.flow?.dob]);

  const handleBack = useCallback(() => {
    if (isRound2) {
      openSheet("leave");
      return;
    }
    if (!step) return;
    if (step === "consent") {
      // The first screen: on the Android app, back closes the app as it would anywhere else; on the web it stays put.
      if (Capacitor.isNativePlatform()) void App.exitApp();
      return;
    }
    if (NO_BACK_STEPS.has(step)) return; // choosing and reveal play through; back waits for them
    const target = backTargetFor(step, state.flow?.answers.tb != null);
    if (target) router.replace(target);
  }, [isRound2, openSheet, step, router, state.flow?.answers.tb]);

  // The popstate listener is registered once and reads the latest values through refs, so it is never stale
  // and never re-registered (re-registering would change its order against Next's own listener).
  const backRef = useRef(handleBack);
  const sheetsRef = useRef(stack.length);
  const guardedRef = useRef(false);
  const lastBackRef = useRef(0);
  backRef.current = handleBack;
  sheetsRef.current = stack.length;
  const wantsGuard = !!step;
  guardedRef.current = wantsGuard;

  // Arm the guard after every screen change: a replace overwrote the previous guard with the new screen's entry.
  useEffect(() => {
    if (!wantsGuard) return;
    const cur = window.history.state as Record<string, unknown> | null;
    if (cur && cur[GUARD]) return;
    window.history.pushState({ ...(cur ?? {}), [GUARD]: true }, "", window.location.href);
  }, [pathname, wantsGuard]);

  useEffect(() => {
    function onPopState(e: PopStateEvent) {
      if (sheetsRef.current > 0) return; // SheetProvider owns this while a sheet is open
      if (!guardedRef.current) return;
      e.stopImmediatePropagation();
      const cur = window.history.state as Record<string, unknown> | null;
      window.history.pushState({ ...(cur ?? {}), [GUARD]: true }, "", window.location.href);
      const t = Date.now();
      if (t - lastBackRef.current < BACK_DEBOUNCE_MS) return;
      lastBackRef.current = t;
      backRef.current();
    }
    // Capture phase: at the window, capture listeners run before Next's own popstate listener.
    window.addEventListener("popstate", onPopState, true);
    return () => window.removeEventListener("popstate", onPopState, true);
  }, []);

  const onBackTap = useCallback(() => {
    const t = Date.now();
    if (t - lastBackRef.current < BACK_DEBOUNCE_MS) return;
    lastBackRef.current = t;
    handleBack();
  }, [handleBack]);

  const fill = step ? stageFill(step) : null;
  const stageIdx = fill ? fill.findIndex((f) => f < 1) : -1;
  const showBack = !!step && !NO_BACK_STEPS.has(step);

  return (
    <OnboardingToastProvider>
      <div className={styles.screen}>
        {fill && (
          <div className={styles.rule} role="progressbar" aria-label={STAGE_LABELS[stageIdx < 0 ? 2 : stageIdx]} aria-valuemin={0} aria-valuemax={3} aria-valuenow={Number(fill.reduce((a, b) => a + b, 0).toFixed(2))}>
            {fill.map((f, k) => (
              <span key={k} className={styles.part}>
                <i style={{ width: `${f * 100}%` }} />
              </span>
            ))}
          </div>
        )}
        {showBack && (
          <button type="button" className="icon-btn back" onClick={onBackTap} aria-label={isRound2 ? "Leave" : "Back"}>
            {isRound2 ? X_ICON : BACK_ICON}
          </button>
        )}
        {children}
      </div>
    </OnboardingToastProvider>
  );
}
