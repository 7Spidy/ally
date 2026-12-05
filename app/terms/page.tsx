import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL } from "@/lib/legal";
import styles from "../privacy/page.module.css";

export const metadata: Metadata = {
  title: "Terms of Use — Ally",
  description: "Terms of Use for the Ally AI companion app operated by redream.in.",
};

/** Terms of Use (CUG feedback, Dec 2026). Covers India (IT Rules 2026, DPDP), EU (AI Act Art. 50, GDPR, consumer law) and US (NY, CA companion-chatbot laws). */
export default function TermsPage() {
  return (
    <main id="termsPage" className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <Link href="/" className={styles.backLink}>
            <svg viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back to Ally
          </Link>
          <h1 className={styles.title}>Terms of Use</h1>
          <p className={styles.meta}>
            <strong>Effective Date:</strong> {LEGAL.termsDate} &nbsp;|&nbsp; <strong>Version:</strong> {LEGAL.termsVersion}
          </p>
        </header>
        <article className={styles.content}>
          <div className={styles.summaryBox}><p><strong>Summary:</strong> Ally is an AI. Every character is fictional. You must be 18 or older. Do not use Ally for emergencies, medical, legal or financial decisions. You own what you write, you can delete it any time, and we never sell your data.</p></div>
          <h2>1. Who we are and what these terms cover</h2>
          <p>These Terms of Use (&quot;Terms&quot;) are an agreement between you and <strong>{LEGAL.entity}</strong>, trading as redream.in, {LEGAL.address}, India (&quot;we&quot;, &quot;us&quot;). They cover the Ally app on Android and the web at <a href="https://ally.redream.in">https://ally.redream.in</a> (&quot;Ally&quot;). Our <Link href="/privacy">Privacy Policy</Link> is part of these Terms.</p>
          <p>By tapping &quot;I agree&quot; or using Ally, you accept these Terms. If you do not agree, do not use Ally.</p>
          <h2>2. Ally is an AI, not a person</h2>
          <ul>
          <li>Every companion in Ally is a <strong>fictional character played by an artificial intelligence</strong>. No human writes their messages, and nobody in Ally is a real person.</li>
          <li>Companion images, video and voice are <strong>synthetically generated</strong>. We label them as AI-generated in the app and, where technically feasible, embed provenance metadata. You must not remove those labels or metadata.</li>
          <li>We remind you that you are talking to an AI when you start a chat and <strong>at least every 3 hours</strong> of continued use.</li>
          <li>A companion can be wrong, can misremember, and can say things that are inaccurate. Do not rely on anything a companion says as fact.</li>
          </ul>
          <h2>3. Not a substitute for professional help</h2>
          <ul>
          <li>Ally is for companionship and conversation. It is <strong>not</strong> a therapist, doctor, lawyer, financial adviser or licensed professional of any kind, and a companion will never claim to be one.</li>
          <li><strong>If you are in crisis or danger, contact emergency services now.</strong> India: 112, Tele-MANAS 14416, iCall 9152987821. US: 988. EU: 112. Other countries: your local emergency number.</li>
          <li>When a conversation suggests self-harm or suicidal thoughts, the companion stops role-play, responds sincerely and shows crisis resources. Our safety protocol is described on our <Link href="/safety">Safety page</Link>.</li>
          </ul>
          <h2>4. Who can use Ally</h2>
          <ul>
          <li>You must be <strong>18 or older</strong>. We ask your date of birth during sign-up. If we learn that a user is under 18, we close the account and delete its data.</li>
          <li>You must be legally able to enter a contract where you live, and not barred from using Ally under applicable law.</li>
          <li>Companion chatbots may not be suitable for some people, including minors and people in a vulnerable state. Use Ally responsibly and take breaks.</li>
          </ul>
          <h2>5. Your account</h2>
          <ul>
          <li>You can start without an email (an anonymous account). If you save an account with your email, keep your login secure. You are responsible for activity on your account.</li>
          <li>One person per account. Do not share, sell or transfer your account.</li>
          <li>You can log out everywhere or delete your account at any time from Settings &gt; Account.</li>
          </ul>
          <h2>6. What you can and cannot do</h2>
          <p>You agree <strong>not</strong> to use Ally to:</p>
          <ol>
          <li>Break any law, including India&apos;s IT Act 2000 and IT Rules, or the laws where you live.</li>
          <li>Create, request or share sexual content involving minors, or any content that sexualises a person who appears to be under 18. This is reported to authorities.</li>
          <li>Create or share non-consensual intimate imagery, deepfakes of real people, or content that impersonates a real person.</li>
          <li>Harass, threaten or abuse others, or promote violence, terrorism, self-harm or hatred against any group.</li>
          <li>Try to make a companion produce instructions for weapons, drugs, malware or other serious harm.</li>
          <li>Reverse-engineer, scrape, overload or attack Ally, bypass usage limits or safety features, or use bots to access it.</li>
          <li>Use Ally&apos;s outputs to train another AI model, or resell Ally.</li>
          </ol>
          <p>We may limit, pause or close an account that breaks these rules. Where the law requires, we will tell you why and how to appeal (section 12). We remind all users of these rules at least once every three months.</p>
          <h2>7. Content</h2>
          <ul>
          <li><strong>Your messages</strong> belong to you. You give us a limited licence to store and process them only to run Ally for you (for example, to generate replies and let your companion remember what you told it), to keep Ally safe, and as described in the Privacy Policy. We do not use your conversations to advertise to you and we never sell them.</li>
          <li><strong>Companion replies</strong> are generated for your personal, non-commercial use. Characters, artwork, names and the Ally brand belong to us.</li>
          <li><strong>Memory:</strong> companions remember key facts you share. You can see and delete these on the companion&apos;s profile, or delete everything in Settings.</li>
          </ul>
          <h2>8. Plans, payments and refunds</h2>
          <ul>
          <li>Ally offers a free allowance and paid plans (for example Pro, Max and Ultra). Prices are shown in the app in Indian rupees, including applicable taxes, before you pay.</li>
          <li>On Android, payments are processed by Google Play Billing and on the web by Razorpay. We do not store your card or UPI details.</li>
          <li><strong>Renewal:</strong> plans are subscriptions that renew automatically at the end of each period until you cancel. Cancel any time in Google Play (Payments &amp; subscriptions) or Settings &gt; Plan; you keep access until the period ends. We remind you before a renewal where the law requires it.</li>
          <li><strong>Refunds:</strong> If a payment fails but money is deducted, or you are charged twice, we refund it within 7 working days. Purchases made through Google Play also follow Google Play&apos;s refund policy. Unused time on a plan is otherwise not refundable, except where the law gives you a right to one.</li>
          <li><strong>EU and UK users:</strong> you have a 14-day right to withdraw from a digital service contract. When you buy, you ask us to start the service immediately and acknowledge that you lose the right of withdrawal once it has been fully performed; if you withdraw earlier we refund the unused part.</li>
          <li><strong>US users:</strong> where state law requires it, you can cancel online as easily as you signed up.</li>
          </ul>
          <h2>9. Availability and changes</h2>
          <ul>
          <li>Companions keep &quot;office hours&quot; and may reply slowly or not at once. This is part of the design, not a fault.</li>
          <li>We may change, pause or retire features, plans or characters. If we make a change that materially reduces a paid plan, we will tell you in advance and offer a pro-rata refund.</li>
          <li>We may update these Terms. For material changes we will notify you in the app at least 15 days before they take effect. Continuing to use Ally after that means you accept the new Terms.</li>
          </ul>
          <h2>10. Privacy and data rights</h2>
          <p>How we collect and use data is in the <Link href="/privacy">Privacy Policy</Link>. In short:</p>
          <ul>
          <li><strong>India (DPDP Act 2023):</strong> you can access, correct and erase your data, withdraw consent, and nominate someone to exercise your rights. You can complain to the Data Protection Board of India if we do not resolve your grievance.</li>
          <li><strong>EU/EEA/UK (GDPR):</strong> you also have rights to portability, restriction and objection, and can complain to your local data protection authority.</li>
          <li><strong>US (California CCPA/CPRA and similar state laws):</strong> you can know, delete and correct your data and opt out of sale or sharing. We do not sell or share personal information for cross-context advertising.</li>
          </ul>
          <h2>11. Safety</h2>
          <p>We maintain a published safety protocol that covers: detecting expressions of suicidal ideation or self-harm, stopping role-play and showing crisis resources, blocking sexual content with anyone we believe is under 18, and not presenting companions as licensed professionals. It is at <Link href="/safety">ally.redream.in/safety</Link>. Where the law requires (for example California from July 2027), we report aggregate, non-identifying statistics on how often it activates.</p>
          <h2>12. Grievances, complaints and appeals</h2>
          <p><strong>Grievance Officer (India IT Rules 2021 and DPDP Act 2023):</strong></p>
          <p>{LEGAL.grievanceOfficer}, Grievance Officer, {LEGAL.entity}, {LEGAL.address}. Email: grievance@redream.in.</p>
          <ul>
          <li>We acknowledge a complaint within 24 hours and resolve it within <strong>7 days</strong>.</li>
          <li>If you report intimate or sexual content of yourself shared without consent, we act within <strong>2 hours</strong>. Lawful government or court orders are acted on within <strong>3 hours</strong>.</li>
          <li>If you disagree with a decision to remove content or restrict your account, reply to the decision email to appeal. EU users may also use an out-of-court dispute settlement body under the Digital Services Act.</li>
          </ul>
          <p>General support: support@redream.in. Privacy: privacy@redream.in.</p>
          <h2>13. Disclaimers and liability</h2>
          <ul>
          <li>Ally is provided &quot;as is&quot;. We do not promise it will always be available, error-free, or that companions&apos; messages are accurate or suitable for you.</li>
          <li>To the extent the law allows, our total liability to you for any claim is limited to the amount you paid us in the 12 months before the claim, or INR 1,000 if you paid nothing.</li>
          <li>Nothing in these Terms limits liability for death or personal injury caused by negligence, fraud, or any liability that cannot be limited by law, and nothing removes rights you have as a consumer where you live.</li>
          </ul>
          <h2>14. Ending the agreement</h2>
          <p>You can stop using Ally and delete your account at any time. We may suspend or end your access if you seriously or repeatedly break these Terms, or if the law requires us to. When an account is deleted we erase its data as described in the Privacy Policy, except what we must keep by law.</p>
          <h2>15. Governing law and disputes</h2>
          <ul>
          <li>These Terms are governed by the laws of India. Courts at {LEGAL.courtCity}, India have jurisdiction, subject to the next point.</li>
          <li><strong>If you are a consumer in the EU, UK or a US state</strong> that gives you the right to sue in your home courts or under your local consumer law, you keep that right. We do not require US users to give up the right to bring a claim under state law.</li>
          <li>Before going to court, please contact us at grievance@redream.in so we can try to resolve it.</li>
          </ul>
          <h2>16. Contact</h2>
          <p>{LEGAL.entity}, {LEGAL.address}, India. Email: support@redream.in.</p>

        </article>
      </div>
    </main>
  );
}
