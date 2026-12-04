"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import { WAITLIST_CODE } from "@/lib/waitlistCode.mjs";

// Inlined at build. Unset (a preview without them): the plain heading, no request.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;


// An answer later than this keeps the plain heading, so the line never changes under a thumb
// already on its way to Get Latent.
const WAIT_MS = 2000;

// A display name is free text, capped only in length, and this heading sits large on our own
// domain. So only something that reads as a first name is shown, after NFKC folds look-alike
// forms (full-width letters) into plain ones: a letter (any script) first, at most two accent
// marks on any letter so none can stack into a tower, then letters, apostrophes and hyphens,
// up to 24 in all. No dot, so it can never read as a web address, and never our own name.
// Anything else keeps the plain heading.
const NAME = /^\p{L}\p{M}{0,2}(?:\p{L}\p{M}{0,2}|['’-]){0,23}$/u;

/** The name to show for `raw`, or null for the plain heading. */
function shownName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFKC").trim();
  if (!NAME.test(name) || name.toLowerCase() === "latent") return null;
  return name;
}

/**
 * The page's heading: "Kai invited you to Latent" when the code names its owner, else
 * "You're invited to Latent".
 *
 * Asked from the visitor's own browser, never from the server. `invite_code_valid` limits
 * guesses per caller, keyed for signed-out callers on the address Cloudflare sees; asked
 * server-side, every visitor would share Vercel's address and one script's misses would
 * blank the name for everyone. A real code costs nothing, but a dead one (a deleted
 * account's link, a typo) is a miss, and misses count toward the signed-out guess cap the app's
 * code screen shares: past it, that check goes blind for everyone for a while
 * (20261113210100_code_guess_gate.sql). The answer names only member and gate codes, by the
 * first word of the display name; a channel's code, a dead one, a refusal or no Supabase
 * config all keep the plain heading.
 *
 * A plain `fetch` with the headers `supabase-js` sends (the key as `apikey` and as the
 * bearer), not the client: the library would put about 65 kB of script on a page whose one
 * job is a fast tap on Get Latent.
 */
export default function InviteHeading({ code }: { code: string | null }) {
  const [inviter, setInviter] = useState<string | null>(null);

  useEffect(() => {
    if (!code || code === WAITLIST_CODE || !url || !anonKey) return;
    const request = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      request.abort();
    }, WAIT_MS);
    // Broken, not just unnamed (a rotated key, a moved endpoint): said, so it is seen. Not
    // once the page is hidden: Get Latent leaves for the store, which cuts the request off
    // or lets the timer run out, and that is the page working.
    const failed = (reason: string) => {
      if (document.visibilityState !== "hidden") track("invite_page_name_failed", { reason });
    };
    fetch(`${url}/rest/v1/rpc/invite_code_valid`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_code: code }),
      signal: request.signal,
    })
      .then((response) => {
        if (!response.ok) {
          failed(`http_${response.status}`);
          return null;
        }
        // A 200 that is not JSON (a captive portal's page) is a bad answer, not the network.
        return response.json().catch(() => {
          failed("bad_body");
          return null;
        });
      })
      .then((answer) => {
        const name = answer?.ok === true ? shownName(answer.inviter) : null;
        if (name) setInviter(name);
      })
      .catch(() => {
        // Leaving the page aborts too; only a give-up or a network failure is a failure.
        if (timedOut || !request.signal.aborted) failed(timedOut ? "timeout" : "network");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [code]);

  return (
    <h1 className="font-kalix text-[44px] leading-[1.05] tracking-tight text-paper [overflow-wrap:anywhere]">
      {inviter ? (
        <>
          {/* Isolated, so a name's own direction never reorders the words around it. */}
          <bdi>{inviter}</bdi> invited you
          <br />
          to Latent
        </>
      ) : (
        <>
          You&rsquo;re invited
          <br />
          to Latent
        </>
      )}
    </h1>
  );
}
