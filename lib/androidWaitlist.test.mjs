// The Android waitlist pop-up's helpers, run as written (`npm test`). public/home/waitlist.js is
// a browser module in a package without "type": "module", so it is imported from its source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../public/home/waitlist.js", import.meta.url), "utf8");
const wl = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));

test("a typed number becomes E.164, the way people actually type it", () => {
  const cases = [
    ["US", "(415) 555-0123", "+14155550123"],
    ["US", "415.555.0123", "+14155550123"],
    ["US", "1-415-555-0123", "+14155550123"],       // a leading 1 typed out of habit
    ["US", "+1 415 555 0123", "+14155550123"],      // autofill gives the whole number
    ["CA", "604 555 0199", "+16045550199"],
    ["GB", "07700 900123", "+447700900123"],        // the trunk 0 is dropped after +44
    ["GB", "+44 7700 900123", "+447700900123"],
    ["GB", "0044 7700 900123", "+447700900123"],    // the international prefix
    ["KR", "010-1234-5678", "+821012345678"],
    ["IN", "098765 43210", "+919876543210"],
    ["IT", "06 1234 5678", "+390612345678"],        // Italy keeps its 0
    ["MX", "55 1234 5678", "+525512345678"],
    ["DE", "+49 151 23456789", "+4915123456789"],
  ];
  for (const [region, typed, want] of cases) assert.equal(wl.toE164(region, typed), want, `${region} ${typed}`);
});

test("numbers that cannot be real are refused before the round trip", () => {
  for (const [region, typed] of [
    ["US", "555-0123"],          // too short
    ["US", "(015) 555-0123"],    // no North American area code starts with 0
    ["US", "+1 415 555 01234"],  // eleven digits after the 1
    ["GB", "+0447700900123"],    // a country code cannot start with 0
    ["US", "call me"],
    ["ZZ", "12345678"],          // a region the picker does not offer
    ["US", ""],
  ]) assert.equal(wl.toE164(region, typed), null, `${region} ${typed}`);
});

test("the picker starts on the browser's own region when it is listed", () => {
  assert.equal(wl.defaultRegion(["en-GB", "en"]), "GB");
  assert.equal(wl.defaultRegion(["ko-KR"]), "KR");
  assert.equal(wl.defaultRegion(["fr"]), "US");
  assert.equal(wl.defaultRegion(["pt-PT"]), "US");     // not in the list
  assert.equal(wl.defaultRegion(undefined), "US");
});

test("closing the pop-up removes only the waitlist marker", () => {
  assert.equal(wl.withoutMarker("https://trylatent.co/?waitlist=android"), "/");
  assert.equal(wl.withoutMarker("https://trylatent.co/?waitlist=android&utm_source=ig&mobile=1#faq"), "/?utm_source=ig&mobile=1#faq");
  // An absolute path, never a relative one: the page's <base href="/home/"> would send a relative
  // replaceState to /home/, which 404s on reload.
  assert.ok(wl.withoutMarker("https://trylatent.co/?waitlist=android").startsWith("/"));
});

test("an email typo is caught before the round trip; the server has the last word", () => {
  for (const ok of ["a@b.co", "first.last+tag@gmail.com", "x@sub.example.org"]) assert.ok(wl.looksLikeEmail(ok), ok);
  for (const bad of ["", "a@b", "a b@c.com", "a@b,c.com", "<a@b.com>", "@b.com"]) assert.ok(!wl.looksLikeEmail(bad), bad);
});

test("every answer from the server maps to what the form shows", () => {
  assert.deepEqual(wl.outcomeOf(200, { ok: true }), { ok: true });
  assert.deepEqual(wl.outcomeOf(200, { ok: false, reason: "rate_limited" }), { ok: false, reason: "rate_limited" });
  assert.deepEqual(wl.outcomeOf(200, { ok: false, reason: "invalid" }), { ok: false, reason: "invalid" });
  assert.deepEqual(wl.outcomeOf(404, { code: "PGRST202" }), { ok: false, reason: "http", status: 404 });
  assert.deepEqual(wl.outcomeOf(500, null), { ok: false, reason: "http", status: 500 });
});

test("the key in the page is the public anon key of the app project, never a server key", () => {
  const key = source.match(/const PROD = \{[\s\S]*?key: "([^"]+)"/)[1];
  const claims = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
  assert.equal(claims.role, "anon");
  assert.equal(claims.ref, "wdbggblonxvdbshlaprp");
  assert.ok(!/service_role|sb_secret_/.test(source));
});

test("the consent wording is the approved one", () => {
  assert.equal(wl.CONSENT_TEXT, "By adding your number, you agree to one text from Latent when Android launches. " +
    "Not required to join. Msg & data rates may apply. Reply STOP to opt out.");
});
