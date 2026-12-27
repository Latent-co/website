import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import config from "../next.config.mjs";

const url = "/privacy/android";
const route = (await config.rewrites()).beforeFiles.find(r => r.source === url);
const html = readFileSync(new URL("../public/privacy/android.html", import.meta.url), "utf8");

test("the Android privacy notice is linked from the main policy and works without scripts", () => {
  assert.equal(route?.destination, "/privacy/android.html");
  const parent = readFileSync(new URL("../app/privacy/page.tsx", import.meta.url), "utf8");
  assert.match(parent, /href="\/privacy\/android"/);
  assert.match(html, /<h1>Latent for Android Privacy Policy<\/h1>/);
  assert.match(html, /<time datetime="\d{4}-\d{2}-\d{2}">/);
  assert.match(html, /co\.trylatent/);
  assert.doesNotMatch(html, /<(script|iframe|form|object|embed|img|base)\b|\son\w+=/i);
  const contacts = html.match(/<!--email_off--><a href="mailto:support@trylatent\.co">support@trylatent\.co<\/a><!--\/email_off-->/g);
  assert.ok(contacts?.length, "the support address must work without Cloudflare’s email decoder");
});

test("both Android notice URLs block active content and allow only the embedded stylesheet", async () => {
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const hash = createHash("sha256").update(css).digest("base64");
  const rules = await config.headers();
  for (const source of [url, route.destination]) {
    const rule = rules.find(r => r.source === source);
    assert.ok(rule, source);
    const headers = Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]));
    assert.equal(headers["Content-Security-Policy"],
      `default-src 'none'; style-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
    assert.match(headers["Cache-Control"] ?? "", /(?:^|,\s*)no-transform(?:,|$)/);
    assert.equal(headers["Referrer-Policy"], "no-referrer");
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
  }
});
