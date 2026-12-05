"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAlly } from "@/state/useAlly";
import { COPY } from "@/lib/copy";
import { NAME_MAX, checkName } from "@/lib/nameCheck";
import styles from "./page.module.css";

export default function NamePage() {
  const router = useRouter();
  const { state, dispatch } = useAlly();
  const [value, setValue] = useState(state.flow?.displayName ?? "");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (state.flow?.kind === "round2") router.replace("/onboarding/gender");
  }, [state.flow, router]);

  if (!state.flow || state.flow.kind === "round2") return null;

  const result = checkName(value);
  const canContinue = result.ok;
  const error = touched && !result.ok ? COPY.name.errors[result.problem] : null;

  function onContinue() {
    setTouched(true);
    if (!result.ok) return;
    dispatch({ type: "SET_NAME", name: result.value });
    router.replace("/onboarding/questions/disclosure");
  }

  return (
    <>
      <div className="stack">
        <h1 className="q" id="name-q">{COPY.name.question}</h1>
        <label className={styles.box}>
          <svg className={styles.pen} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4z" />
          </svg>
          <input
            className={styles.field}
            // The keyboard opens with the screen, so the user sees where to type (CUG feedback).
            autoFocus
            placeholder={COPY.name.placeholder}
            type="text"
            maxLength={NAME_MAX}
            autoComplete="given-name"
            autoCapitalize="words"
            spellCheck={false}
            aria-labelledby="name-q"
            value={value}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "name-error" : "name-help"}
            onChange={(e) => setValue(e.target.value)}
            onBlur={() => setTouched(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canContinue) onContinue();
            }}
          />
        </label>
        {error ? (
          <p id="name-error" role="alert" className="sub">
            {error}
          </p>
        ) : (
          <p id="name-help" className="sub">
            {COPY.name.helper}
          </p>
        )}
      </div>
      <div className="actions">
        <button type="button" className="btn primary" aria-disabled={!canContinue} onClick={onContinue}>
          {COPY.name.action}
        </button>
      </div>
    </>
  );
}
