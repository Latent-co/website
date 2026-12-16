/* Latent home page — the Android waitlist pop-up.

   The "Join Waitlist · Android · Coming Jan 2027" badges (data-waitlist="hero|close") open it,
   and so does trylatent.co/android, which redirects to /?waitlist=android (next.config.mjs).
   It saves through the app project's signed-out door, public.join_android_waitlist
   (Latent-co/latent, migration 20261215063818), straight from the browser: through a server of
   ours every visitor would share that server's address and the per-address limit would stop
   working. The waitlist-confirm edge function then emails each new inbox a confirmation.

   A Cloudflare Turnstile check runs while the pop-up is open; its token goes with the sign-up
   and is verified before any email is sent, so a bot's sign-ups are saved but never mailed.

   The pure helpers below are exported so `npm test` can run them (lib/androidWaitlist.test.mjs);
   everything that touches the page runs only in a browser. */

// The app project's URL and publishable (anon) key: public by design, the same pair the
// /early-access page ships. TRADEOFF: rotating the key needs this line edited as well as the
// Vercel env; upgrade path: generate this pair at build time once preview builds have it.
const PROD = {
  url: "https://wdbggblonxvdbshlaprp.supabase.co",
  key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndkYmdnYmxvbnh2ZGJzaGxhcHJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM1NTI4MzAsImV4cCI6MjA5OTEyODgzMH0.EjQWotZyvcr3Rt4-CnMhelOsiARmOV1yxL5soiwbRF4",
  turnstile: "0x4AAAAAAGxz4k0Z1HRmEVlB",
};
// `scripts/db` local stack, and Cloudflare's documented always-pass test key.
const LOCAL = {
  url: "http://127.0.0.1:54321",
  key: "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH",
  turnstile: "1x00000000000000000000AA",
};

// The approved wording. The database records it as 'android-launch-2026-12'
// (join_android_waitlist, Latent-co/latent): changing this text needs a new label there too,
// so the record still says which words each person agreed to.
export const CONSENT_TEXT = "By adding your number, you agree to one text from Latent when Android launches. " +
  "Not required to join. Msg & data rates may apply. Reply STOP to opt out.";
// The bot check's lines. After a press that could not go through, the widget's own success
// replaces PENDING, ANSWER or CANT_CHECK with READY, so the form never says to wait for what is
// done; UNCHECKABLE stays, since nothing can pass there.
const ANSWER_NOW = "Answer the check above to finish joining.";
const PENDING = "Still checking this browser. Press Join Waitlist again in a moment.";
const ANSWER = "Answer the check above, then press Join Waitlist.";
const CANT_CHECK = "We couldn't check this browser. Try again, or try another browser.";
const UNCHECKABLE = "This browser can't be checked. Try another browser.";
const READY = "Ready. Press Join Waitlist.";

// Country picker: region, calling code, whether a national number is written with a leading
// trunk 0 that is dropped after the code (07700 900123 in the UK is +44 7700 900123), and how
// many digits a national number has. Italy keeps its leading 0, so it is not a trunk country.
// Any other country is reached by typing the full number with its +.
export const COUNTRIES = [
  ["US", "1", false, 10, 10], ["CA", "1", false, 10, 10], ["GB", "44", true, 9, 10], ["AU", "61", true, 9, 9],
  ["IN", "91", true, 10, 10], ["KR", "82", true, 8, 10], ["MX", "52", false, 10, 10], ["ES", "34", false, 9, 9],
  ["DE", "49", true, 6, 12], ["FR", "33", true, 9, 9], ["IT", "39", false, 6, 11], ["NL", "31", true, 9, 9],
  ["BR", "55", true, 10, 11], ["PH", "63", true, 8, 10], ["NG", "234", true, 8, 10], ["JP", "81", true, 9, 10],
  ["SG", "65", false, 8, 8], ["CO", "57", false, 10, 10],
].map(([region, code, trunk, min, max]) => ({ region, code, trunk, min, max }));

const fits = (country, national) => national.length >= country.min && national.length <= country.max;

/** The listed country an E.164 number belongs to: the picked one when its code matches, else the
 *  first listed country with that code (the US for +1), else null. */
export function regionOf(e164, picked) {
  const chosen = COUNTRIES.find((c) => c.region === picked);
  if (chosen && e164.startsWith("+" + chosen.code)) return chosen.region;
  const byCode = [...COUNTRIES].sort((a, b) => b.code.length - a.code.length).find((c) => e164.startsWith("+" + c.code));
  return byCode ? byCode.region : null;
}

/** A typed number as { e164, region } (region "ZZ", unknown, for a country we do not list), or
 *  null if it cannot be a real number. */
export function parsePhone(picked, input) {
  const raw = String(input ?? "").trim();
  if (!raw) return null;
  const typed = raw.replace(/[\s().\- ]/g, "");
  let e164;
  if (typed.startsWith("+")) e164 = "+" + typed.slice(1);              // typed (or autofilled) in full
  else if (typed.startsWith("00")) e164 = "+" + typed.slice(2);        // the international prefix
  else {
    const country = COUNTRIES.find((c) => c.region === picked);
    if (!country || !/^[0-9]+$/.test(typed)) return null;
    let national = typed;
    if (country.trunk && national.startsWith("0")) national = national.slice(1);
    if (country.code === "1" && national.length === 11 && national.startsWith("1")) national = national.slice(1);
    // The country code typed without its +: "44 7700 900123" with GB picked.
    if (!fits(country, national) && national.startsWith(country.code) && fits(country, national.slice(country.code.length))) {
      national = national.slice(country.code.length);
    }
    e164 = "+" + country.code + national;
  }
  if (!/^\+[1-9][0-9]{7,14}$/.test(e164)) return null;
  let region = regionOf(e164, picked);
  if (region) {
    const country = COUNTRIES.find((c) => c.region === region);
    // "+44 (0)7700 900123": the trunk 0 written after the code, as people often do.
    if (country.trunk && e164.startsWith("+" + country.code + "0")) e164 = "+" + country.code + e164.slice(2 + country.code.length);
    if (!fits(country, e164.slice(1 + country.code.length))) return null;
    // North America: no area code starts with 0 or 1.
    if (country.code === "1" && !/^\+1[2-9]/.test(e164)) return null;
    // +1 is shared with the Caribbean and the Pacific territories: their own countries, not ours.
    if (country.code === "1" && NANP_ELSEWHERE.has(e164.slice(2, 5))) region = null;
  }
  return { e164, region: region ?? "ZZ" };
}

// +1 area codes of other countries (the independent Caribbean nations and the British overseas
// territories, with their own texting rules), so a number there is saved as an unlisted country.
// US territories (Puerto Rico, the US Virgin Islands, Guam, the Northern Marianas, American
// Samoa) are on US carriers under US rules, so they stay US.
const NANP_ELSEWHERE = new Set(["242", "246", "264", "268", "284", "345", "441", "473", "649", "658",
  "664", "721", "758", "767", "784", "809", "829", "849", "868", "869", "876"]);

// Cloudflare's client-side error codes a retry cannot fix (its error-code table, "Retry: No"):
// a bad, unknown or disabled sitekey, a domain not authorised for it, a wrong clock.
const NO_RETRY = new Set(["110100", "110110", "110200", "200100", "400020", "400021", "400070"]);
// Fresh attempts the page makes on its own after a failure, before it gives up until the next press.
export const BOT_RETRIES = 1;
// How long a check may say nothing at all (no token, nothing to answer, no failure) before a press
// takes it for stuck and starts it over: far longer than a press waits, so a slow one is not cut.
export const BOT_SILENT_MS = 20000;

/** What the page does with the first error from the current attempt's widget (retry: "never"
 *  leaves every retry to the page; a repeat of the same failure, which Cloudflare says can happen,
 *  finds the attempt no longer live and is ignored). "unavailable": a retry cannot help. "leave":
 *  an unanswered challenge timed out, and Turnstile's own refresh-timeout puts up a fresh one.
 *  "retry": one fresh attempt, after a short pause. "give-up": none left until the next press. */
export function botErrorAction(code, retriesUsed) {
  const c = String(code ?? "");
  if (NO_RETRY.has(c)) return "unavailable";
  if (c === "110620") return "leave";
  return retriesUsed < BOT_RETRIES ? "retry" : "give-up";
}

/** One form's Turnstile check. Every attempt is a widget of its own, so a report from an earlier
 *  attempt is told apart by which widget sent it, never by timing. Turnstile refreshes an expired
 *  token and puts up a fresh challenge after one times out by itself; after an error it does
 *  nothing (retry: "never"), and this retries in the background (botErrorAction). A press reads
 *  state(); press() first starts over a check that has given up or gone silent, so that press
 *  waits for the new attempt.
 *  deps: api() (window.turnstile), load() (Cloudflare's script), box (the element the widget goes
 *  in; a challenge is on screen when it has height, since interaction-only shows the widget only
 *  when a person has something to answer), sitekey, now(), later(fn, ms) / cancel(handle), and
 *  onReady() (a token arrived), onAsk() (a challenge is coming up), onFail(unavailable). */
export function createBotCheck(deps) {
  let attempt = null, retriesUsed = 0, retryTimer = null, dead = false;
  const remove = (a) => { if (a?.widgetId != null) { try { deps.api()?.remove(a.widgetId); } catch { /* already gone */ } } };
  const fail = (a, unavailable) => {
    if (a.status === "failed" || a.status === "unavailable") return;
    a.status = unavailable ? "unavailable" : "failed";
    deps.onFail(unavailable);
  };
  function begin() {
    if (dead) return;
    deps.cancel(retryTimer); retryTimer = null;
    remove(attempt);
    const a = { widgetId: null, status: "loading", heardAt: deps.now() };
    attempt = a;
    const mine = () => !dead && attempt === a;
    deps.load().then(() => {
      if (!mine()) return;
      if (!deps.api()) return fail(a, false);   // loaded something else (a portal's page): try again later
      a.status = "live";   // before render: its error-callback may report a failure at any time after
      a.heardAt = deps.now();
      let id;
      try { id = deps.api().render(deps.box, {
        sitekey: deps.sitekey, theme: "dark", size: "flexible", appearance: "interaction-only", action: "android_waitlist",
        "refresh-expired": "auto", "refresh-timeout": "auto", retry: "never",
        callback: () => {
          // A check found impossible stays so. Any other takes its token: a retry due stands down,
          // and one that had given up recovers (onReady turns the failure line into READY).
          if (!mine() || a.status === "unavailable") return;
          a.status = "live";
          a.heardAt = deps.now();
          retriesUsed = 0;
          deps.onReady();
        },
        // Without this Turnstile throws into the page on every failure; returning true tells it
        // the failure is handled, so it logs no warning either (Cloudflare's docs).
        "error-callback": (code) => {
          if (!mine() || a.status !== "live") return true;   // an earlier attempt's, or a repeat
          const act = botErrorAction(code, retriesUsed);
          if (act === "unavailable") fail(a, true);
          else if (act === "give-up") fail(a, false);
          else if (act === "leave") a.heardAt = deps.now();
          else if (act === "retry") {
            a.status = "retrying";
            retriesUsed++;
            retryTimer = deps.later(() => { retryTimer = null; if (mine() && a.status === "retrying") begin(); }, 1500);
          }
          return true;
        },
        "before-interactive-callback": () => { if (mine()) { a.heardAt = deps.now(); deps.onAsk(); } },
        // refresh-expired fetches a new token itself; that is the check at work, not silence.
        "expired-callback": () => { if (mine()) a.heardAt = deps.now(); },
        "unsupported-callback": () => { if (mine()) fail(a, true); },
      }); } catch { return fail(a, true); }   // a setup no retry gets past
      if (id == null) return fail(a, false);   // no widget: the next press tries again
      a.widgetId = id;
    }, () => { if (mine()) fail(a, false); });   // the script could not load (or took too long)
  }
  function state() {
    const a = attempt, api = deps.api();
    let token = null;
    if (a?.status === "live" && a.widgetId != null && api) {
      try { token = api.isExpired(a.widgetId) ? null : (api.getResponse(a.widgetId) || null); } catch { token = null; }
    }
    return {
      token,
      challenge: a?.status === "live" && !token && (deps.box.offsetHeight ?? 0) > 0,
      failed: a?.status === "failed" || a?.status === "unavailable",
      unavailable: a?.status === "unavailable",
    };
  }
  return {
    start: begin,
    state,
    // At a press: a check that gave up, or has said nothing for BOT_SILENT_MS, starts over, and
    // the press waits for the new attempt.
    press() {
      const a = attempt, s = state();
      const silent = a?.status === "live" && !s.token && !s.challenge && deps.now() - a.heardAt > BOT_SILENT_MS;
      if (a?.status === "failed" || silent) { retriesUsed = 0; begin(); }
    },
    // A token went with a request: a new attempt for the next try (it is single-use).
    spent() { if (attempt?.status !== "unavailable") { retriesUsed = 0; begin(); } },
    destroy() { dead = true; deps.cancel(retryTimer); retryTimer = null; remove(attempt); attempt = null; },
  };
}

/** Waits for a Turnstile token. read() says where the check stands ({ token, challenge, failed }:
 *  the current token, if any, whether a challenge is on screen, and whether no token is coming
 *  (the check failed, or could not load)); alive() says whether the form that asked is still
 *  there. Resolves the token, or null once ms have passed with no challenge showing, the check
 *  has failed, or the form is gone. A challenge on screen extends the wait, never past maxMs. */
export function waitForToken(read, ms, alive, poll = 1000, maxMs = 120000) {
  const started = Date.now();
  return new Promise((resolve) => {
    const tick = () => {
      const s = read();
      if (s.token || s.failed || !alive()) return resolve(s.token || null);
      if (Date.now() - started < ms || (s.challenge && Date.now() - started < maxMs)) return setTimeout(tick, Math.min(poll, ms));
      resolve(null);
    };
    tick();
  });
}

/** Just the E.164 form, or null. */
export const toE164 = (picked, input) => parsePhone(picked, input)?.e164 ?? null;

/** The region the picker starts on: the browser's own, when it is one we list. */
export function defaultRegion(languages) {
  for (const tag of languages ?? []) {
    const region = String(tag).split("-")[1]?.toUpperCase();
    if (region && COUNTRIES.some((c) => c.region === region)) return region;
  }
  return "US";
}

/** The page's address without the ?waitlist marker, every other part kept. */
export function withoutMarker(href) {
  const url = new URL(href);
  url.searchParams.delete("waitlist");
  return url.pathname + url.search + url.hash;
}

/** A loose email shape check, to catch a typo before the round trip. The server decides. */
export function looksLikeEmail(value) {
  return /^[^\s@,<>"]+@[^\s@,<>"]+\.[^\s@,<>"]{2,}$/.test(String(value ?? "").trim());
}

/** What a response from join_android_waitlist means. */
export function outcomeOf(status, body) {
  if (status === 200 && body && body.ok === true) return { ok: true };
  if (status === 200 && body && body.reason === "rate_limited") return { ok: false, reason: "rate_limited" };
  if (status === 200 && body && body.reason === "invalid") return { ok: false, reason: "invalid" };
  return { ok: false, reason: "http", status };
}

/** Whether a pointer at (x, y) is outside a box. */
export const outside = (rect, x, y) => x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;

/* ── the page ─────────────────────────────────────────────────────────────────────────── */

const STILLS = ["chloe-12", "eddie-21", "krabbykai-06", "landon-03", "malcolm-24", "rosie-09"];
const SVG = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}, ...children) {
  const node = tag.startsWith("svg:") ? document.createElementNS(SVG, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === "text") node.textContent = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children) if (c) node.append(c);
  return node;
}
const icon = (paths, cls) => {
  const svg = el("svg:svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: cls });
  for (const p of paths) svg.append(el("svg:path", p));
  return svg;
};

let turnstileLoad = null;   // one load of Cloudflare's script per page, however often it is asked for
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  if (turnstileLoad) return turnstileLoad;
  const s = el("script", { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", async: true });
  const load = new Promise((resolve, reject) => {
    // Ends this load. Only this load's own outcome may forget it: a newer one may have started.
    const end = (ok) => {
      clearTimeout(timer);
      s.onload = s.onerror = null;
      if (!ok) s.remove();   // the next load starts afresh rather than piling up failed tags
      if (!ok && turnstileLoad === load) turnstileLoad = null;
      if (ok) resolve(); else reject(new Error("turnstile"));
    };
    // A request that never finishes (a captive portal, a proxy holding it open) must not keep
    // every check loading for the life of the page: give up on it, so the next press loads again.
    const timer = setTimeout(() => end(false), 15000);
    // A portal can answer with a page of its own: loaded, but no Turnstile.
    s.onload = () => end(!!window.turnstile);
    s.onerror = () => end(false);
  });
  turnstileLoad = load;
  document.head.append(s);
  return load;
}

function start() {
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const cfg = local ? LOCAL : PROD;
  const badges = [...document.querySelectorAll("[data-waitlist]")];
  const marked = new URL(location.href).searchParams.get("waitlist") === "android";
  const supported = typeof HTMLDialogElement === "function" && "showModal" in HTMLDialogElement.prototype &&
    typeof AbortSignal === "function" && typeof AbortSignal.timeout === "function" &&
    typeof crypto === "object" && typeof crypto.randomUUID === "function";
  // Not launched here yet, or a browser too old for the pop-up: the badges stay hidden, and a
  // /android visitor simply lands on the home page with a clean address.
  if (!cfg.turnstile || !supported) {
    if (marked) history.replaceState(history.state, "", withoutMarker(location.href));
    return;
  }
  badges.forEach((b) => { b.hidden = false; });

  const track = (name, props) => { try { window.latentTrack?.(name, props); } catch { /* analytics never breaks the form */ } };
  const reduce = document.documentElement.classList.contains("reduce");

  let dialog, body, opener, placement;
  let emailInput, phoneInput, regionSelect, consentLine, errorLine, goButton, emailRow, phoneRow;
  const messages = { email: "", phone: "", form: "" };
  // Each opening of the pop-up, and each rebuilt form, is a generation. Async work (a sign-up in
  // flight, Cloudflare's script, a token) that finishes after its generation is over is dropped.
  let gen = 0;
  let check = null;   // the current form's bot check (createBotCheck)
  // The "Wrong email?" code from the last sign-up, while the form on screen is correcting it.
  let fixCode = null;
  // This page load's own random id, sent with every sign-up: the server keeps a working code for
  // the page that started a sign-up (a retry gets it back) and for nobody else.
  const client = crypto.randomUUID();
  let downOutside = false;

  function build() {
    const close = el("button", { type: "button", class: "wl__x", "aria-label": "Close" },
      icon([{ d: "M6 6l12 12M18 6L6 18", stroke: "currentColor", "stroke-width": "2.4", "stroke-linecap": "round" }]));
    close.addEventListener("click", () => dialog.close());
    const strip = el("div", { class: "wl__strip", "aria-hidden": "true" });
    for (const n of STILLS) strip.append(el("i", { style: `background-image:url(assets/sessions/${n}.jpg)` }));
    body = el("div", { class: "wl__body" });
    // data-lenis-prevent: the page's smooth scrolling is stopped while this is open, and a stopped
    // Lenis swallows every wheel event except inside an element marked like this.
    dialog = el("dialog", { class: "wl", "aria-labelledby": "wl-title", "data-lenis-prevent": true },
      el("span", { class: "wl__grab", "aria-hidden": "true" }), close, strip, body);
    dialog.addEventListener("close", onClose);
    // Only a press and a release both outside the card close it: a text selection that ends past
    // the card's edge, or a click on its own padding, must not throw away what was typed.
    dialog.addEventListener("pointerdown", (e) => { downOutside = outside(dialog.getBoundingClientRect(), e.clientX, e.clientY); });
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog && downOutside && outside(dialog.getBoundingClientRect(), e.clientX, e.clientY)) dialog.close();
      downOutside = false;
    });
    document.body.append(dialog);
  }

  function showForm(values = {}, code = null) {
    gen++;
    fixCode = code;
    messages.email = messages.phone = messages.form = "";
    const region = values.region ?? defaultRegion(navigator.languages);
    regionSelect = el("select", { class: "wl__cc", "aria-label": "Country" });
    for (const c of COUNTRIES) {
      regionSelect.append(el("option", { value: c.region, selected: c.region === region, text: `${c.region} +${c.code}` }));
    }
    emailInput = el("input", { type: "email", name: "email", autocomplete: "email", inputmode: "email",
      enterkeyhint: "next", placeholder: "you@email.com", required: true, "aria-describedby": "wl-err" });
    emailInput.value = values.email ?? "";
    phoneInput = el("input", { id: "wl-phone", type: "tel", name: "phone", autocomplete: "tel", inputmode: "tel",
      enterkeyhint: "go", placeholder: "Optional", "aria-describedby": "wl-consent wl-err" });
    phoneInput.value = values.phone ?? "";
    consentLine = el("p", { class: "wl__consent", id: "wl-consent", text: CONSENT_TEXT, hidden: !phoneInput.value });
    errorLine = el("p", { class: "wl__err", id: "wl-err", role: "alert", hidden: true });
    goButton = el("button", { class: "wl__go", type: "submit", text: "Join Waitlist" });
    const botBox = el("div", { class: "wl__bot", id: "wl-bot" });
    emailRow = el("label", { class: "wl__row" }, el("span", { text: "Email" }), emailInput);
    phoneRow = el("div", { class: "wl__row" }, el("span", {}, el("label", { for: "wl-phone", text: "Phone" })), regionSelect, phoneInput);
    const form = el("form", { method: "post", novalidate: true },
      el("div", {},
        el("h2", { id: "wl-title", tabindex: "-1" }, document.createTextNode("Latent for Android,"), el("br"), el("em", { text: "January 2027." })),
        el("p", { class: "wl__sub", text: "Join and we'll tell you the day it's out." })),
      el("div", { class: "wl__group" }, emailRow, phoneRow),
      errorLine,
      el("p", { class: "wl__hint" },
        icon([{ fill: "currentColor", d: "M13 2 4 14h7l-1 8 9-12h-7z" }]),
        el("span", {}, document.createTextNode("For "), el("b", { text: "earliest access" }), document.createTextNode(", also enter your phone number."))),
      consentLine,
      botBox,
      goButton,
      el("p", { class: "wl__fine" }, document.createTextNode("No spam. Only the Android launch. "), el("a", { href: "/privacy", text: "Privacy" })));
    body.replaceChildren(form);

    // "Next" on the email field goes to the phone field. Enter would submit the form, and a phone
    // added on a later sign-up of the same email is never saved.
    emailInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); phoneInput.focus(); }
    });
    phoneInput.addEventListener("input", () => { consentLine.hidden = !phoneInput.value.trim(); });
    emailInput.addEventListener("blur", () => {
      const bad = !!emailInput.value.trim() && !looksLikeEmail(emailInput.value);
      setMessage("email", bad ? "That email doesn't look right." : "");
    });
    phoneInput.addEventListener("blur", () => {
      const bad = !!phoneInput.value.trim() && !parsePhone(regionSelect.value, phoneInput.value);
      setMessage("phone", bad ? "Check the number, or leave it blank." : "");
    });
    form.addEventListener("submit", (e) => { e.preventDefault(); submit(); });
    check?.destroy();
    check = createBotCheck({
      api: () => window.turnstile, load: loadTurnstile, box: botBox, sitekey: cfg.turnstile,
      now: Date.now, later: (fn, ms) => setTimeout(fn, ms), cancel: (h) => clearTimeout(h),
      // After a press that could not go through, the line follows the check: ready when a token
      // arrives, a request to answer when a challenge comes up, the failure when it gives up.
      onReady: () => { if ([PENDING, ANSWER, CANT_CHECK].includes(messages.form)) setMessage("form", READY); },
      onAsk: () => { if ([PENDING, CANT_CHECK].includes(messages.form)) setMessage("form", ANSWER); },
      onFail: (unavailable) => {
        if ([PENDING, ANSWER].includes(messages.form)) setMessage("form", unavailable ? UNCHECKABLE : CANT_CHECK);
      },
    });
    check.start();
  }

  // One line under the fields, one message per field: leaving one field never hides another's.
  function setMessage(which, text) {
    messages[which] = text;
    emailRow.classList.toggle("bad", !!messages.email);
    phoneRow.classList.toggle("bad", !!messages.phone);
    const shown = messages.email || messages.phone || messages.form;
    errorLine.textContent = shown;
    errorLine.hidden = !shown;
    errorLine.classList.toggle("ok", shown === READY);
  }

  function showDone(email, hadPhone, values, code) {
    gen++;
    check?.destroy(); check = null;
    const sent = el("p", { class: "wl__sent" },
      icon([{ d: "M4 6h16v12H4z M4 7l8 6 8-6", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linejoin": "round" }]),
      el("span", {}, document.createTextNode("Confirmation on its way to"), el("b", { text: email })));
    const fix = el("button", { type: "button", class: "wl__link", text: "Wrong email?" });
    // The correction replaces this sign-up (fix_android_waitlist), using the code it answered.
    fix.addEventListener("click", () => { showForm(values, code); emailInput.focus(); });
    const back = el("button", { type: "button", class: "wl__ghost", text: "Back to Latent" });
    back.addEventListener("click", () => dialog.close());
    body.replaceChildren(
      el("div", { class: "wl__done" },
        el("span", { class: "wl__tag", text: "Latent for Android" }),
        el("h2", { class: "wl__big", id: "wl-title", tabindex: "-1", text: "You're in." }),
        el("span", { class: "wl__date", text: "Launching January 2027" }),
        sent,
        el("p", { text: hadPhone
          ? "Check your inbox. We'll also text you if texts from us can reach your country."
          : "Check your inbox. We'll email you again the day Latent for Android is out." }),
        fix),
      back);
    back.focus();
  }

  async function submit() {
    if (goButton.disabled) return;
    const mine = gen;
    const email = emailInput.value.trim();
    const phoneTyped = phoneInput.value.trim();
    const phone = phoneTyped ? parsePhone(regionSelect.value, phoneTyped) : null;
    setMessage("form", "");
    if (!looksLikeEmail(email)) {
      setMessage("email", email ? "That email doesn't look right." : "Add your email to join.");
      emailInput.focus();
      return;
    }
    if (phoneTyped && !phone) {
      setMessage("phone", "Check the number, or leave it blank.");
      phoneInput.focus();
      return;
    }
    setMessage("email", ""); setMessage("phone", "");
    const controls = [emailInput, phoneInput, regionSelect, goButton];
    for (const control of controls) control.disabled = true;
    goButton.replaceChildren(el("span", { class: "spin", "aria-hidden": "true" }), el("span", { text: "Joining…" }));
    const values = { email, phone: phoneTyped, region: regionSelect.value };
    const live = () => mine === gen && dialog.open;
    const bot = check;   // this form's check: the wait may read it once more after a close destroys it
    const fail = (reason, status, message, spent) => {
      track("android_waitlist_failed", { placement, reason, status: status ?? null });
      for (const control of controls) control.disabled = false;
      goButton.textContent = "Join Waitlist";
      setMessage("form", message);
      if (spent) bot.spent();   // the token went with the request: the next try needs a new one
    };

    bot.press();
    const token = await waitForToken(() => {
      const s = bot.state();
      // A challenge to answer: say so now, not when the wait gives up, and only while it shows.
      if (s.challenge && !s.token) { if (messages.form !== ANSWER_NOW) setMessage("form", ANSWER_NOW); }
      else if (messages.form === ANSWER_NOW) setMessage("form", "");
      return s;
    }, 8000, live, 250);
    if (!live()) return;
    if (messages.form === ANSWER_NOW) setMessage("form", "");
    if (!token) {
      const s = bot.state();
      if (s.unavailable) return fail("bot_unavailable", null, UNCHECKABLE, false);
      if (s.failed) return fail("bot_check", null, CANT_CHECK, false);   // the next press starts over
      if (s.challenge) return fail("bot_unanswered", null, ANSWER, false);
      return fail("bot_pending", null, PENDING, false);   // still loading, a retry due, or a slow check
    }

    const call = async (name, args) => {
      const res = await fetch(cfg.url + "/rest/v1/rpc/" + name, {
        method: "POST",
        signal: AbortSignal.timeout(10000),
        headers: { apikey: cfg.key, Authorization: "Bearer " + cfg.key, "Content-Type": "application/json" },
        body: JSON.stringify(args),
      });
      let json = null;
      try { json = await res.json(); } catch { /* judged by status */ }
      return { status: res.status, json };
    };
    const signUp = { p_email: email, p_phone: phone?.e164 ?? null, p_country: phone?.region ?? null,
                     p_sms_consent: !!phone, p_bot_token: token, p_client: client };
    let answer;
    try {
      // A correction ("Wrong email?") replaces the sign-up it came from. The server treats a code
      // that no longer works (over 30 minutes, or used up) as an ordinary sign-up.
      answer = fixCode
        ? await call("fix_android_waitlist", { p_fix: fixCode, ...signUp })
        : await call("join_android_waitlist", signUp);
    } catch (e) {
      if (!live()) return;
      return fail(e?.name === "TimeoutError" ? "timeout" : "network", null, "Couldn't reach us. Check your connection and try again.", true);
    }
    if (!live()) return;
    const out = outcomeOf(answer.status, answer.json);
    if (out.ok) {
      track("android_waitlist_joined", { placement, has_phone: !!phone, corrected: !!fixCode });
      showDone(email, !!phone, values, typeof answer.json?.fix === "string" ? answer.json.fix : null);
      return;
    }
    if (out.reason === "rate_limited") return fail("rate_limited", null, "Lots of sign-ups from your network right now. Try again in a few minutes, or on mobile data.", true);
    if (out.reason === "invalid") return fail("invalid", null, "Something in the form doesn't look right. Check your email and number.", true);
    return fail("http", out.status, "Something went wrong on our side. Try again in a moment.", true);
  }

  function open(where, from) {
    if (!dialog) build();
    if (dialog.open) return;
    placement = where;
    opener = from ?? null;
    dialog.classList.toggle("wl--still", reduce);
    dialog.showModal();          // first: if it throws, the page's scrolling is left alone
    window.__lenis?.stop();
    showForm();
    // From a link: focus the title, so a phone keyboard does not jump up unasked.
    if (where === "link") dialog.querySelector("#wl-title").focus();
    else emailInput.focus();
    track("android_waitlist_opened", { placement });
  }

  function onClose() {
    gen++;
    fixCode = null;
    window.__lenis?.start();
    check?.destroy(); check = null;
    if (new URL(location.href).searchParams.has("waitlist")) history.replaceState(history.state, "", withoutMarker(location.href));
    opener?.focus();
    // The desktop page skips its width-change reload while the pop-up is open (site.js); let it
    // catch up now. Not a "resize" event: that would re-run the hero's layout for nothing.
    window.dispatchEvent(new Event("latent:waitlist-closed"));
  }

  badges.forEach((b) => b.addEventListener("click", () => open(b.dataset.waitlist, b)));
  if (marked) open("link");
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
