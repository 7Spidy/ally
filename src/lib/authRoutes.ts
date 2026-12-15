/**
 * Spec §5.1.6: which routes need a Supabase session (anonymous counts).
 * P3: `/admin` and everything under it also needs profiles.role = 'admin'.
 * Pure.
 */

export type RouteAccess = "public" | "session" | "admin";

const PUBLIC_EXACT = new Set(["/", "/onboarding/consent", "/blocked", "/login", "/privacy", "/terms", "/safety", "/delete-account"]);
// /api/chat/, /api/cron/, and /api/billing/ answer 401 themselves (a session
// or the cron/RTDN secret), rather than being redirected to `/` by the guard.
const PUBLIC_PREFIXES = ["/login/", "/auth/", "/api/test/", "/api/chat/", "/api/cron/", "/api/billing/"];

export function routeAccess(pathname: string): RouteAccess {
  const path = pathname.split("?")[0].split("#")[0];
  const normalised = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  if (PUBLIC_EXACT.has(normalised)) return "public";
  if (PUBLIC_PREFIXES.some((p) => normalised.startsWith(p))) return "public";
  if (normalised === "/admin" || normalised.startsWith("/admin/")) return "admin";
  return "session";
}
