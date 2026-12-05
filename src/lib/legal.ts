/**
 * Business details shown on the Terms and Safety pages. Fill these in before public launch:
 * the Terms read "[to be confirmed]" until each value is set.
 */
const TBC = "[to be confirmed]";

export const LEGAL = {
  /** Registered legal entity that operates Ally (trades as redream.in). */
  entity: TBC,
  /** Registered office address in India. */
  address: TBC,
  /** Named Grievance Officer (IT Rules 2021, DPDP Act 2023). */
  grievanceOfficer: TBC,
  /** City whose courts have jurisdiction. */
  courtCity: TBC,
  grievanceEmail: "grievance@redream.in",
  supportEmail: "support@redream.in",
  privacyEmail: "privacy@redream.in",
  /** Shown as "Effective" and "Last updated". */
  termsDate: "5 December 2026",
  termsVersion: "1.0",
} as const;
