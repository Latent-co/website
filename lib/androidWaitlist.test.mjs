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

test("a bot-check error: retried once by the page, never when it cannot help", () => {
  assert.equal(wl.botErrorAction("600010", 0), "retry");
  assert.equal(wl.botErrorAction("300030", 0), "retry");
  assert.equal(wl.botErrorAction(undefined, 0), "retry");
  assert.equal(wl.botErrorAction("600010", wl.BOT_RETRIES), "give-up");
  // A retry cannot fix these (Cloudflare's error-code table).
  for (const code of ["110100", "110110", "110200", "200100", "400020", "400021", "400070"]) {
    assert.equal(wl.botErrorAction(code, 0), "unavailable", code);
  }
  // An unanswered challenge timing out is Turnstile's own refresh-timeout's to handle.
  assert.equal(wl.botErrorAction("110620", 0), "leave");
});

// A fake Turnstile and a hand-wound clock, to drive one form's check through its states.
function rig({ loadFails = false, render = null, noApi = false } = {}) {
  const widgets = [];
  const timers = [];
  let clock = 0, loads = 0;
  const events = [];
  const box = { offsetHeight: 0 };
  const api = {
    render(container, opts) {
      assert.equal(container, box);
      widgets.push({ opts, token: null, removed: false });
      return render ? render(widgets.length - 1) : widgets.length - 1;
    },
    remove(id) { widgets[id].removed = true; },
    getResponse: (id) => widgets[id].token ?? undefined,
    isExpired: () => false,
  };
  const check = wl.createBotCheck({
    api: () => (noApi ? undefined : api), box, sitekey: "site",
    load: () => { loads++; return loadFails ? Promise.reject(new Error("blocked")) : Promise.resolve(); },
    now: () => clock,
    later: (fn, ms) => { const t = { at: clock + ms, fn }; timers.push(t); return t; },
    cancel: (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); },
    onReady: () => events.push("ready"), onAsk: () => events.push("ask"), onFail: (u) => events.push(u ? "unavailable" : "failed"),
  });
  const settle = () => new Promise((r) => setImmediate(r));
  const wind = async (ms) => {
    clock += ms;
    for (const t of timers.filter((x) => x.at <= clock)) { timers.splice(timers.indexOf(t), 1); t.fn(); }
    await settle();
  };
  const w = (i = widgets.length - 1) => widgets[i];
  return { check, widgets, w, box, events, wind, settle, loads: () => loads };
}

test("the bot check: Turnstile is told never to retry, and the page's error handler marks errors handled", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  const o = r.w().opts;
  assert.equal(o.retry, "never");
  assert.equal(o["refresh-timeout"], "auto");
  assert.equal(o.appearance, "interaction-only");
  assert.equal(o["error-callback"]("600010"), true);
});

test("the bot check: one fresh attempt on a new widget, and the old widget's repeats are ignored", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  const first = r.w(0);
  first.opts["error-callback"]("600010");
  first.opts["error-callback"]("600010");          // the same failure reported again
  assert.equal(r.widgets.length, 1, "nothing yet: the retry waits a moment");
  assert.equal(r.check.state().failed, false, "a failure with a retry due is not a failed check");
  await r.wind(1500);
  assert.equal(r.widgets.length, 2, "the retry is a new widget");
  assert.ok(first.removed, "and the old one is gone");
  first.opts["error-callback"]("600010");          // a late repeat from the old widget
  assert.equal(r.check.state().failed, false, "a late repeat from an earlier attempt changes nothing");
  r.w().token = "tok"; r.w().opts.callback("tok");
  assert.equal(r.check.state().token, "tok");
  assert.deepEqual(r.events, ["ready"]);
});

test("the bot check: a second failure gives up and says so once; the next press starts over and waits", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  r.w().opts["error-callback"]("600010");
  await r.wind(1500);
  r.w().opts["error-callback"]("600010");
  r.w().opts["error-callback"]("600010");
  assert.equal(r.check.state().failed, true);
  assert.deepEqual(r.events, ["failed"], "said once, however often it is reported");
  r.check.press();
  await r.settle();
  assert.equal(r.widgets.length, 3, "the press starts a fresh attempt");
  assert.equal(r.check.state().failed, false, "and waits for it rather than failing at once");
  r.w().opts["error-callback"]("600010");          // retries are counted afresh for the press
  assert.equal(r.check.state().failed, false);
  await r.wind(1500);
  assert.equal(r.widgets.length, 4);
});

test("the bot check: what a retry cannot fix fails at once, and a press does not retry it", async () => {
  for (const trigger of [(o) => o["error-callback"]("110200"), (o) => o["unsupported-callback"]()]) {
    const r = rig();
    r.check.start(); await r.settle();
    trigger(r.w().opts);
    assert.deepEqual(r.check.state(), { token: null, challenge: false, failed: true, unavailable: true });
    assert.deepEqual(r.events, ["unavailable"]);
    r.check.press(); r.check.spent(); await r.wind(5000);
    assert.equal(r.widgets.length, 1, "no new widget");
  }
});

test("the bot check: a challenge timing out is left to Turnstile, and a still-running check is never reset", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  r.w().opts["error-callback"]("110620");
  r.check.press();
  await r.wind(60000);
  assert.equal(r.widgets.length, 1, "no retry, no reset: the check keeps running");
  assert.equal(r.check.state().failed, false);
});

test("the bot check: a challenge is the live widget showing, and coming up is announced", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  assert.equal(r.check.state().challenge, false);
  r.w().opts["before-interactive-callback"]();
  r.box.offsetHeight = 65;
  assert.equal(r.check.state().challenge, true);
  assert.deepEqual(r.events, ["ask"]);
  r.w().opts["error-callback"]("600010");          // failed, its box still drawn: not a challenge
  assert.equal(r.check.state().challenge, false);
});

test("the bot check: a token arriving while a retry is due keeps its widget", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  r.w().opts["error-callback"]("600010");
  r.w().token = "tok"; r.w().opts.callback("tok");
  await r.wind(1500);
  assert.equal(r.widgets.length, 1, "no retry once the token is in");
  assert.equal(r.check.state().token, "tok");
});

test("the bot check: a check found unsupported while a retry is due stays unavailable", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  r.w().opts["error-callback"]("600010");
  r.w().opts["unsupported-callback"]();
  await r.wind(1500);
  assert.equal(r.widgets.length, 1);
  assert.equal(r.check.state().unavailable, true);
});

test("the bot check: a check that goes silent is started over by a press, a slow one is not", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  await r.wind(wl.BOT_SILENT_MS - 1000);
  r.check.press(); await r.settle();
  assert.equal(r.widgets.length, 1, "still within its time: left alone");
  await r.wind(2000);
  r.check.press(); await r.settle();
  assert.equal(r.widgets.length, 2, "silent past its time: a new attempt");
  // A challenge on screen is not silence.
  r.box.offsetHeight = 65;
  await r.wind(wl.BOT_SILENT_MS * 2);
  r.check.press(); await r.settle();
  assert.equal(r.widgets.length, 2);
});

test("the bot check: a widget that never comes back is retried by the press; a render that throws is not", async () => {
  const none = rig({ render: () => null });
  none.check.start(); await none.settle();
  assert.equal(none.check.state().failed, true);
  assert.equal(none.check.state().unavailable, false);
  none.check.press(); await none.settle();
  assert.equal(none.widgets.length, 2);
  const throws = rig({ render: () => { throw new Error("bad parameter"); } });
  throws.check.start(); await throws.settle();
  assert.equal(throws.check.state().unavailable, true);
  assert.deepEqual(throws.events, ["unavailable"]);
  throws.check.press(); await throws.settle();
  assert.equal(throws.widgets.length, 1);
});

test("the bot check: a token resets the retries, so a later failure is retried again", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  r.w().opts["error-callback"]("600010");
  await r.wind(1500);
  r.w().token = "tok"; r.w().opts.callback("tok");
  r.w().opts["error-callback"]("600010");          // the refreshed token's check fails later on
  assert.equal(r.check.state().failed, false, "retried, not given up");
  await r.wind(1500);
  assert.equal(r.widgets.length, 3);
});

test("the bot check: a token, or a token expiring, counts as the check at work, not silence", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  await r.wind(10000);
  r.w().token = "tok"; r.w().opts.callback("tok");
  await r.wind(15000);
  r.w().token = null;                              // expired: refresh-expired is fetching a new one
  r.w().opts["expired-callback"]();
  await r.wind(15000);                             // 30 s since the token, 15 s since it expired
  r.check.press(); await r.settle();
  assert.equal(r.widgets.length, 1, "a refresh under way is not torn down");
});

test("the bot check: a check found impossible stays so, whatever arrives later", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  r.w().opts["unsupported-callback"]();
  r.w().token = "tok"; r.w().opts.callback("tok");
  assert.equal(r.check.state().unavailable, true);
  assert.deepEqual(r.events, ["unavailable"]);
});

test("the bot check: a script that loads without Turnstile (a portal's page) fails, and the press tries again", async () => {
  const r = rig({ noApi: true });
  r.check.start(); await r.settle();
  assert.deepEqual(r.check.state(), { token: null, challenge: false, failed: true, unavailable: false });
  r.check.press(); await r.settle();
  assert.equal(r.loads(), 2);
});

test("the bot check: a script that cannot load fails, and the press loads it again", async () => {
  const r = rig({ loadFails: true });
  r.check.start(); await r.settle();
  assert.equal(r.check.state().failed, true);
  assert.deepEqual(r.events, ["failed"]);
  r.check.press(); await r.settle();
  assert.equal(r.loads(), 2);
});

test("the bot check: a spent token gets a new widget, and a closed form hears nothing more", async () => {
  const r = rig();
  r.check.start(); await r.settle();
  const first = r.w();
  first.token = "tok"; first.opts.callback("tok");
  r.check.spent(); await r.settle();
  assert.equal(r.widgets.length, 2);
  assert.equal(r.check.state().token, null, "the spent token is not offered again");
  first.opts["error-callback"]("600010");          // the spent widget reports late
  await r.wind(1500);
  assert.equal(r.widgets.length, 2, "an earlier widget's report cannot restart the current attempt");
  r.w().opts["error-callback"]("600010");          // ...nor use up the current attempt's retry
  assert.equal(r.check.state().failed, false);
  await r.wind(1500);
  assert.equal(r.widgets.length, 3);
  r.check.destroy();
  assert.ok(r.w().removed);
  r.w().opts["error-callback"]("600010"); r.w().opts.callback("x");
  await r.wind(5000);
  assert.deepEqual(r.events, ["ready"], "nothing after destroy");
  assert.equal(r.widgets.length, 3);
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
