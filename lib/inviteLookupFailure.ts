// Whether the invite page's inviter lookup failed in a way worth sending
// (`invite_page_name_failed`, app/i/[code]/InviteHeading.tsx), and how to describe it.

export type LookupEnd = {
  /** The HTTP status of a refused request; absent when no response came at all. */
  status?: number;
  /** The page gave up waiting (WAIT_MS). */
  timedOut: boolean;
  /** The heading went away first (the page navigated or unmounted). */
  left: boolean;
  /** The page was hidden at any point while it waited. */
  wasHidden: boolean;
};

/** The event's properties, or null when nothing is broken. */
export function lookupFailure(end: LookupEnd): Record<string, string | number> | null {
  // A refusal from the server is broken whatever the page was doing: leaving for the store
  // cannot produce one.
  if (end.status !== undefined) return { reason: "http", status: end.status };
  // No answer at all. Get Latent leaving for the store hides the page and suspends the request,
  // which then times out or errors whenever the visitor comes back; that is the page working,
  // and so is the page going away.
  if (end.left || end.wasHidden) return null;
  return { reason: end.timedOut ? "timeout" : "no_answer" };
}
