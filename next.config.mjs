import { WAITLIST_CODE } from "./lib/waitlistCode.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // PostHog's API paths end in a slash (/e/, /decide/); without this Next 308s them.
  skipTrailingSlashRedirect: true,

  // /early-access is served by this app now — see app/early-access/. It has been
  // through three shapes: it lived on the apex, then moved to its own deployment and
  // got a 307, then got proxied back here with a rewrite so the apex could own the URL.
  // The rewrite worked but kept the survey in a separate repo and a separate Vercel
  // project, which is the thing that made it awkward to change. It is one codebase now,
  // so there is no origin to proxy to and no assetPrefix dance to keep the two builds
  // from fighting over /_next.
  // Invite links (`/i/<code>`) are a page now, app/i/[code]/, not a redirect: it copies the
  // link before sending someone to the store, which is how the code survives the install.
  // With the app installed the link never reaches here at all. This file is what tells iOS
  // to open the app instead, and Apple only reads it as JSON.
  // The home page is two static pages in public/home/: index.html for laptops and tablets,
  // mobile.html for phones, built as full-screen scenes. Both are served at `/` so a shared
  // link works on either; the user agent picks, and ?desktop=1 / ?mobile=1 force one (for
  // testing). iPads and Android tablets say neither "iPhone" nor "Android ... Mobile", so
  // they get the desktop page, which handles their widths.
  async rewrites() {
    const phone = ".*(?:iPhone|iPod|Android.+Mobile|Windows Phone).*";
    return {
      beforeFiles: [
        // Keep this notice readable without the app layout's analytics or JavaScript.
        { source: "/privacy/android", destination: "/privacy/android.html" },
        { source: "/", has: [{ type: "query", key: "desktop", value: "(?:.*)" }], destination: "/home/index.html" },
        { source: "/", has: [{ type: "query", key: "mobile", value: "(?:.*)" }], destination: "/home/mobile.html" },
        { source: "/", has: [{ type: "header", key: "user-agent", value: phone }], destination: "/home/mobile.html" },
        { source: "/", destination: "/home/index.html" },
      ],
      // Analytics go to PostHog through this domain, not posthog.com, so ad blockers that
      // drop third-party trackers don't silently cut the top off every funnel.
      afterFiles: [
        { source: "/ingest/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
        { source: "/ingest/:path*", destination: "https://us.i.posthog.com/:path*" },
      ],
    };
  },

  async headers() {
    return [
      // Allow only the notice's inline stylesheet, including on the direct static URL.
      ...["/privacy/android", "/privacy/android.html"].map(source => ({
        source,
        headers: [
          // Cloudflare otherwise injects a beacon that the policy below blocks.
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate, no-transform" },
          { key: "Content-Security-Policy", value: "default-src 'none'; style-src 'sha256-5+94GrzfN8wAyCjEwHM/7LR9v0ju24Fz0DIjoK7ezp4='; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      })),
      {
        source: "/.well-known/apple-app-site-association",
        headers: [{ key: "Content-Type", value: "application/json" }],
      },
      // One URL, two pages: no cache in front of `/` may hand a phone the desktop page.
      {
        source: "/",
        headers: [{ key: "Vary", value: "User-Agent" }],
      },
    ];
  },

  async redirects() {
    return [
      // The waitlist is closed: Latent is on the App Store (2026-10-01) and every waitlist
      // signup has been emailed an invite (2026-10-16). The survey kept collecting people
      // from Google, Instagram and ChatGPT into a list nobody would ever mail again, so its
      // URLs now go to the invite page instead. Not the bare App Store link: the invite gate
      // is on, and someone who installs with no code is stranded at it. The invite page copies
      // the code before handing them to the store, so the app reads it back on first open.
      // WAITLIST_CODE is the code every waitlist email carried. Temporary (307) on purpose, and
      // the survey page is left in app/early-access: deleting these two lines reopens it.
      { source: "/early-access", destination: `/i/${WAITLIST_CODE}`, permanent: false },
      { source: "/waitlist", destination: `/i/${WAITLIST_CODE}`, permanent: false },
      // trylatent.co/android, the shareable link to the Android waitlist: the home page with its
      // pop-up open (public/home/waitlist.js reads the marker and clears it when the pop-up closes).
      // Temporary on purpose: the page it points at changes when Android ships.
      { source: "/android", destination: "/?waitlist=android", permanent: false },
      // The growth challenge leaderboard moved from /leaderboard to /challenge (2026-11).
      { source: "/leaderboard", destination: "/challenge", permanent: true },
    ];
  },
};

export default nextConfig;
