"use client";

import { useEffect, useState } from "react";

// Inlined at build. Unset (a preview without them): the plain heading, no request.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * The page's heading: "Eddie invited you to Latent" when the code names its owner, else
 * "You're invited to Latent".
 *
 * Asked from the visitor's own browser, never from the server. `invite_code_valid` limits
 * guesses per caller, keyed for signed-out callers on the address Cloudflare sees; asked
 * server-side, every visitor would share Vercel's address and one script's misses would
 * blank the name for everyone. Only a miss counts, so a real link costs the visitor nothing.
 * The answer names only member and gate codes, by the first word of the display name; a
 * channel's code, a dead one, a refusal or no Supabase config all keep the plain heading.
 *
 * A plain `fetch` with the headers `supabase-js` sends (the key as `apikey` and as the
 * bearer), not the client: the library would put about 65 kB of script on a page whose one
 * job is a fast tap on Get Latent.
 */
export default function InviteHeading({ code }: { code: string | null }) {
  const [inviter, setInviter] = useState<string | null>(null);

  useEffect(() => {
    if (!code || !url || !anonKey) return;
    const request = new AbortController();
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
      .then((response) => (response.ok ? response.json() : null))
      .then((answer) => {
        const name = typeof answer?.inviter === "string" ? answer.inviter.trim() : "";
        if (answer?.ok === true && name) setInviter(name);
      })
      .catch(() => {});
    return () => request.abort();
  }, [code]);

  return (
    <h1 className="font-kalix text-[44px] leading-[1.05] tracking-tight text-paper [overflow-wrap:anywhere]">
      {inviter ? (
        <>
          {inviter} invited you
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
