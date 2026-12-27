import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import config from "../next.config.mjs";

test("the Android privacy URL serves readable text without loading website analytics", async () => {
  const route = (await config.rewrites()).beforeFiles.find(r => r.source === "/privacy/android");
  assert.ok(route, "missing Android privacy URL");
  const html = readFileSync(new URL(`../public${route.destination}`, import.meta.url), "utf8");
  assert.match(html, /<h1[^>]*>Latent for Android Privacy Policy<\/h1>/);
  assert.match(html, /co\.trylatent/);
  assert.match(html, /mailto:support@trylatent\.co/);
  assert.doesNotMatch(html, /<(script|iframe|form)\b/i);
});
