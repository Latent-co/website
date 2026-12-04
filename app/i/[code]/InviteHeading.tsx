"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";

// Inlined at build. Unset (a preview without them): the plain heading, no request.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Codes this site hands to strangers itself, which must never say someone invited them:
// /early-access and /waitlist redirect to KPCWC4 (next.config.mjs), a member code whose owner
// the lookup would name.
const UNNAMED = new Set(["KPCWC4"]);

// An answer later than this keeps the plain heading, so the line never changes under a thumb
// already on its way to Get Latent.
const WAIT_MS = 2000;

// A display name is free text, capped only in length, and this heading sits large on our own
// domain. So only something that reads as a first name is shown: letters (any script), with
// the apostrophes and hyphens names use, up to 24 characters. No dot, so it can never read as a
// web address. Anything else keeps the plain heading.
const NAME = /^[\p{L}\p{M}](?:[\p{L}\p{M}'’-]){0,23}$/u;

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
    if (!code || UNNAMED.has(code) || !url || !anonKey) return;
    const request = new AbortController();
    let timedOut = false;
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
        // Broken, not just unnamed (a rotated key, a moved endpoint): said, so it is seen.
        track("invite_page_name_failed", { reason: `http_${response.status}` });
        return null;
      })
      .then((answer) => {
        const name = typeof answer?.inviter === "string" ? answer.inviter.trim() : "";
        if (answer?.ok === true && NAME.test(name)) setInviter(name);
      })
      .catch(() => {
        // Leaving the page aborts too; only a give-up or a network failure is a failure.
        if (timedOut || !request.signal.aborted) {
          track("invite_page_name_failed", { reason: timedOut ? "timeout" : "network" });
        }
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
