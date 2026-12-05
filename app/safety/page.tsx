import type { Metadata } from "next";
import Link from "next/link";
import { HELPLINES } from "@/lib/safety";
import { LEGAL } from "@/lib/legal";
import styles from "../privacy/page.module.css";

export const metadata: Metadata = {
  title: "Safety — Ally",
  description: "How Ally handles crisis, self-harm and age safety in conversations.",
};

/** The published safety protocol (California SB 243, New York GBL Art. 47, India IT Rules). Describes what src/lib/safety.ts and the reply route already do. */
export default function SafetyPage() {
  return (
    <main id="safetyPage" className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <Link href="/" className={styles.backLink}>
            <svg viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back to Ally
          </Link>
          <h1 className={styles.title}>Safety</h1>
          <p className={styles.meta}>
            <strong>Last updated:</strong> {LEGAL.termsDate}
          </p>
        </header>

        <div className={styles.summaryBox}>
          <p>
            <strong>If you are in danger right now:</strong> India: call {HELPLINES.emergency}, Tele-MANAS on {HELPLINES.teleManas} or iCall on {HELPLINES.iCall}. US: call or text 988. EU: call 112. Elsewhere, call your local emergency number.
          </p>
        </div>

        <article className={styles.content}>
          <h2>1. Ally is an AI</h2>
          <p>Every companion is a fictional character played by an AI. Nobody in Ally is a real person. We say so before you start, when you open a chat after time away, and at least every 3 hours of continued chatting. If you ask a companion whether it is real, it tells you plainly that it is an AI.</p>

          <h2>2. Self-harm and suicidal thoughts</h2>
          <ul>
            <li>Every message is checked for signs of hopelessness, self-harm or suicidal thoughts, by the AI itself and by a separate list of phrases in English and Hinglish.</li>
            <li>When there are signs of concern, the companion drops jokes and flirting, asks you directly and sincerely how you are, and gently suggests talking to someone.</li>
            <li>When someone may be in immediate danger, the companion stays in the conversation, speaks plainly and shares crisis numbers. A card with helplines also appears in the chat.</li>
            <li>For the rest of that day the companion stays gentle: no flirting or romance.</li>
            <li>We record only that a safety step happened, never the words of your messages, so we can count how often this protocol is used and report those totals where the law requires.</li>
          </ul>

          <h2>3. Adults only</h2>
          <ul>
            <li>Ally is for people aged 18 and over. We ask your date of birth before you start.</li>
            <li>If you say during a chat that you are under 18, the chat pauses and we ask you to confirm your age. Sexual or romantic content is never offered to anyone we believe is under 18.</li>
            <li>Companion chatbots may not be suitable for some people. If chatting is making you feel worse, take a break or talk to someone you trust.</li>
          </ul>

          <h2>4. Not a professional</h2>
          <p>Companions are not therapists, doctors, lawyers or financial advisers, and never claim to be. They do not give medical, legal or investment advice. For those, please see a qualified professional.</p>

          <h2>5. Reporting a problem</h2>
          <p>
            If a companion said something harmful, or you want to report content, email <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a>. Our grievance process and timelines are in the <Link href="/terms">Terms of Use</Link>, section 12.
          </p>
        </article>
      </div>
    </main>
  );
}
