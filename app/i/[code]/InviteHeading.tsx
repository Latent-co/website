"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import { lookupFailure } from "@/lib/inviteLookupFailure";
import { shownName } from "@/lib/inviterName";
import { WAITLIST_CODE } from "@/lib/waitlistCode.mjs";

// Inlined at build. Unset (a preview without them): the plain heading, no request.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// An answer later than this keeps the plain heading, so the line never changes under a thumb
// already on its way to Get Latent.
const WAIT_MS = 2000;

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
 * config all keep the plain heading, and so does any name `shownName` will not show.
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
    let left = false;
    // Remembered, not read when the request fails: back from the App Store the page is visible
    // again by the time the suspended request gives up.
    let wasHidden = document.visibilityState === "hidden";
    const hidden = () => {
      if (document.visibilityState === "hidden") wasHidden = true;
    };
    const leaving = () => {
      wasHidden = true;
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", leaving);
    const report = (status?: number) => {
      const failure = lookupFailure({ status, timedOut, left, wasHidden });
      if (failure) track("invite_page_name_failed", failure);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      request.abort();
    }, WAIT_MS);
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
        if (response.ok) return response.json();
        // The server refused the request (a rotated key, a moved endpoint).
        report(response.status);
        return null;
      })
      .then((answer) => {
        const name = answer?.ok === true ? shownName(answer.inviter) : null;
        if (name) setInviter(name);
      })
      // No answer at all (a dead host, the network, a hang past WAIT_MS, a body that is not
      // JSON): the plain heading, and sent only if the page stayed in view (`lookupFailure`).
      .catch(() => report())
      .finally(() => {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", hidden);
        window.removeEventListener("pagehide", leaving);
      });
    return () => {
      left = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", leaving);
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
