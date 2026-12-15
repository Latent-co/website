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

test("a country code typed without its + is not added twice", () => {
  for (const [region, typed, want] of [
    ["GB", "44 7700 900123", "+447700900123"],
    ["IN", "91 98765 43210", "+919876543210"],
    ["KR", "82 10 1234 5678", "+821012345678"],
    ["DE", "49 151 23456789", "+4915123456789"],
  ]) assert.equal(wl.toE164(region, typed), want, `${region} ${typed}`);
  // ...and a national number too long for its country is refused, not saved wrong.
  assert.equal(wl.toE164("GB", "07700 9001234567"), null);
});

test("a trunk 0 written after the + code is dropped, as people often write it", () => {
  for (const [region, typed, want] of [
    ["GB", "+44 (0)7700 900123", "+447700900123"],
    ["GB", "+44 07700 900123", "+447700900123"],
    ["US", "0044 (0)7700 900123", "+447700900123"],
    ["DE", "+49 (0)151 23456789", "+4915123456789"],
    ["IT", "+39 06 1234 5678", "+390612345678"],   // Italy's 0 is part of the number
  ]) assert.equal(wl.toE164(region, typed), want, `${region} ${typed}`);
});

test("+1 numbers in other countries are saved as unlisted; US territories stay US", () => {
  assert.deepEqual(wl.parsePhone("US", "+1 876 555 1234"), { e164: "+18765551234", region: "ZZ" });   // Jamaica
  assert.deepEqual(wl.parsePhone("US", "+1 809 555 1234"), { e164: "+18095551234", region: "ZZ" });   // Dominican Republic
  for (const area of ["787", "939", "340", "671", "670", "684"]) {                                      // PR, USVI, Guam, NMI, AS
    assert.deepEqual(wl.parsePhone("US", `(${area}) 555-1234`), { e164: `+1${area}5551234`, region: "US" }, area);
  }
  assert.deepEqual(wl.parsePhone("US", "(415) 555-1234"), { e164: "+14155551234", region: "US" });
});

test("the wait for a bot-check token always ends", async () => {
  const state = { token: null, challenge: false };
  const read = () => state;
  // Plain: no token and no challenge after the wait gives null.
  assert.equal(await wl.waitForToken(read, 30, () => true, 5), null);
  // A token that arrives in time is returned.
  setTimeout(() => { state.token = "tok"; }, 10);
  assert.equal(await wl.waitForToken(read, 200, () => true, 5), "tok");
  state.token = null;
  // A challenge on screen extends the wait past ms, but never past maxMs.
  state.challenge = true;
  const t0 = Date.now();
  assert.equal(await wl.waitForToken(read, 20, () => true, 5, 120), null);
  assert.ok(Date.now() - t0 >= 110, "waited for the challenge");
  // The form closing (or a newer one) ends the wait at once, even mid-challenge.
  let alive = true;
  setTimeout(() => { alive = false; }, 15);
  const t1 = Date.now();
  assert.equal(await wl.waitForToken(read, 20, () => alive, 5, 60000), null);
  assert.ok(Date.now() - t1 < 1000, "stopped when the form was gone");
  // A challenge that times out and is replaced by a fresh one (Turnstile does this itself) is
  // still one wait: answering the new one gives its token, nothing has gone stale in between.
  state.challenge = true;
  setTimeout(() => { state.challenge = false; }, 10);   // the old challenge times out...
  setTimeout(() => { state.challenge = true; }, 15);    // ...and a fresh one appears
  setTimeout(() => { state.challenge = false; state.token = "fresh"; }, 40);
  assert.equal(await wl.waitForToken(read, 30, () => true, 5, 60000), "fresh");
  // A failed check (or one that could not load) ends the wait at once: no token is coming.
  state.token = null; state.challenge = false; state.failed = true;
  const t2 = Date.now();
  assert.equal(await wl.waitForToken(read, 5000, () => true, 5), null);
  assert.ok(Date.now() - t2 < 1000, "a failure does not wait the full time");
});

test("a bot-check error: retried once by the page, never twice for one failure, never when it cannot help", () => {
  const fresh = { retriesUsed: 0, retryPending: false, msSinceReset: 5000 };
  assert.equal(wl.botErrorAction("600010", fresh), "retry");
  assert.equal(wl.botErrorAction("300030", fresh), "retry");
  assert.equal(wl.botErrorAction(undefined, fresh), "retry");
  // The same failure reported again: while the retry waits, or just after it began.
  assert.equal(wl.botErrorAction("600010", { ...fresh, retryPending: true }), "ignore");
  assert.equal(wl.botErrorAction("600010", { ...fresh, msSinceReset: 100 }), "ignore");
  // The fresh attempt failed too.
  assert.equal(wl.botErrorAction("600010", { ...fresh, retriesUsed: wl.BOT_RETRIES }), "give-up");
  // A retry cannot fix these (Cloudflare's table), whatever else is going on.
  for (const code of ["110100", "110110", "110200", "200100", "400020", "400021", "400070"]) {
    assert.equal(wl.botErrorAction(code, { ...fresh, retryPending: true }), "unavailable", code);
  }
  // An unanswered challenge timing out is Turnstile's own refresh-timeout's to handle.
  assert.equal(wl.botErrorAction("110620", fresh), "leave");
  // ...because the widget never retries by itself: the page owns every retry.
  assert.match(source, /retry: "never"/);
  assert.match(source, /"refresh-timeout": "auto"/);
});

test("the saved country is the number's own, not just the picker's", () => {
  assert.deepEqual(wl.parsePhone("MX", "+1 415 555 0123"), { e164: "+14155550123", region: "US" });  // autofill
  assert.deepEqual(wl.parsePhone("CA", "+1 604 555 0199"), { e164: "+16045550199", region: "CA" });  // +1 keeps the pick
  assert.deepEqual(wl.parsePhone("US", "0044 7700 900123"), { e164: "+447700900123", region: "GB" });
  assert.deepEqual(wl.parsePhone("US", "+420 601 123 456"), { e164: "+420601123456", region: "ZZ" }); // a country we don't list
});

test("only a press and a release outside the card count as outside", () => {
  const card = { left: 100, right: 500, top: 100, bottom: 700 };
  assert.ok(wl.outside(card, 20, 20));
  assert.ok(!wl.outside(card, 100, 400));   // on the card's own edge
  assert.ok(!wl.outside(card, 300, 400));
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
