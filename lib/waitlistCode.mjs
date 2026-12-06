// The invite code this site hands to strangers itself: /early-access and /waitlist redirect to
// /i/<this> (next.config.mjs). It is a member code with an owner, so the invite page must never
// name that owner to someone nobody invited (app/i/[code]/InviteHeading.tsx). One copy, read by
// both, so moving the redirect cannot leave the page naming the new code's owner.
export const WAITLIST_CODE = "KPCWC4";
