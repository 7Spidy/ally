"use client";

import { COPY, fill } from "@/lib/copy";
import { QuestionCards } from "../../_components/QuestionCards";
import { useCardQuestion } from "../../_lib/useCardQuestion";

export default function DisclosurePage() {
  const { flow, index, select, isRound2 } = useCardQuestion("q5", "/onboarding/questions/warmth");

  if (!flow) return null;

  return (
    <div className="stack">
      <h1 className="q">{!isRound2 && flow?.displayName ? fill(COPY.q5.questionNamed, { name: flow.displayName }) : COPY.q5.question}</h1>
      {isRound2 && <p className="sub">{COPY.round2.subLine}</p>}
      <QuestionCards options={COPY.q5.options} index={index} onSelect={select} ariaLabel={COPY.q5.question} />
    </div>
  );
}
