import type { Metadata } from "next";
import Invites from "./Invites";

export const metadata: Metadata = {
  title: "Your invites — Latent",
  description: "See how many people are on Latent because of you.",
  // Its own preview text, not the home page's, when the link is shared.
  openGraph: { title: "Your invites — Latent", description: "See how many people are on Latent because of you.", type: "website" },
  // Shared by link, not a page to be found.
  robots: { index: false, follow: false },
};

/**
 * Enter a Latent username, see how many people joined because of them: the ones who joined with
 * their invite, and everyone who joined below those people. It was the growth challenge's
 * leaderboard until December 2026, hence the URL, which people still share.
 *
 * Everything comes from one signed-out call, `invite_reach_view` in the latent repo's
 * backend/supabase/migrations, which holds the counting rule, the limits, and the cap at 100 on
 * every number.
 *
 * It wears the home page's look (invites.css), not the rest of this Next app's.
 */
export default function InvitesPage() {
  return (
    <div className="lb">
      <main className="lb-wrap">
        <header className="lb-nav">
          {/* A plain link: `/` is a rewrite to static HTML, so a Next <Link> prefetch 404s. */}
          <a href="/" aria-label="Latent home">
            <img src="/home/assets/img/wordmark.png" alt="Latent." width={82} height={24} />
          </a>
        </header>
        <Invites />
      </main>
    </div>
  );
}
