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
  // Cloudflare Turnstile site key for trylatent.co. Empty until the widget is created at launch;
  // while empty, the badges stay hidden in production.
  turnstile: "",
};
// `scripts/db` local stack, and Cloudflare's documented always-pass test key.
const LOCAL = {
  url: "http://127.0.0.1:54321",
  key: "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH",
  turnstile: "1x00000000000000000000AA",
};

export const CONSENT_VERSION = "android-launch-2026-12";
export const CONSENT_TEXT = "By adding your number, you agree to one text from Latent when Android launches. " +
  "Not required to join. Msg & data rates may apply. Reply STOP to opt out.";

// Country picker: region, calling code, and whether a national number is written with a
// leading trunk 0 that is dropped after the code (07700 900123 in the UK is +44 7700 900123).
// Italy keeps its leading 0, so it is not here as a trunk country. Any other country is reached
// by typing the full number with its +.
export const COUNTRIES = [
  ["US", "1", false], ["CA", "1", false], ["GB", "44", true], ["AU", "61", true],
  ["IN", "91", true], ["KR", "82", true], ["MX", "52", false], ["ES", "34", false],
  ["DE", "49", true], ["FR", "33", true], ["IT", "39", false], ["NL", "31", true],
  ["BR", "55", true], ["PH", "63", true], ["NG", "234", true], ["JP", "81", true],
  ["SG", "65", false], ["CO", "57", false],
].map(([region, code, trunk]) => ({ region, code, trunk }));

/** A typed number as E.164 (+ and 8–15 digits), or null if it cannot be one. */
export function toE164(region, input) {
  const raw = String(input ?? "").trim();
  if (!raw) return null;
  const digitsOnly = raw.replace(/[\s().\- ]/g, "");
  let e164;
  if (digitsOnly.startsWith("+")) {
    e164 = "+" + digitsOnly.slice(1);                      // typed (or autofilled) in full
  } else if (digitsOnly.startsWith("00")) {
    e164 = "+" + digitsOnly.slice(2);                      // the international prefix
  } else {
    const country = COUNTRIES.find((c) => c.region === region);
    if (!country) return null;
    let national = digitsOnly;
    if (country.trunk && national.startsWith("0")) national = national.slice(1);
    if (country.code === "1" && national.length === 11 && national.startsWith("1")) national = national.slice(1);
    e164 = "+" + country.code + national;
  }
  if (!/^\+[1-9][0-9]{7,14}$/.test(e164)) return null;
  // North America: exactly ten digits after the 1, and no area code starting 0 or 1.
  if (e164.startsWith("+1") && !/^\+1[2-9][0-9]{9}$/.test(e164)) return null;
  return e164;
}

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

function start() {
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const cfg = local ? LOCAL : PROD;
  const badges = [...document.querySelectorAll("[data-waitlist]")];
  if (!cfg.turnstile) return;            // not launched here yet: the badges stay hidden
  badges.forEach((b) => { b.hidden = false; });

  const track = (name, props) => { try { window.latentTrack?.(name, props); } catch { /* analytics never breaks the form */ } };
  const reduce = document.documentElement.classList.contains("reduce");

  let dialog, form, emailInput, phoneInput, regionSelect, consentLine, errorLine, goButton, body, opener, placement;
  let widgetId = null, botToken = null, tokenWaiters = [];

  function build() {
    const close = el("button", { type: "button", class: "wl__x", "aria-label": "Close" },
      icon([{ d: "M6 6l12 12M18 6L6 18", stroke: "currentColor", "stroke-width": "2.4", "stroke-linecap": "round" }]));
    close.addEventListener("click", () => dialog.close());
    const strip = el("div", { class: "wl__strip", "aria-hidden": "true" });
    for (const n of STILLS) strip.append(el("i", { style: `background-image:url(assets/sessions/${n}.jpg)` }));
    body = el("div", { class: "wl__body" });
    dialog = el("dialog", { class: "wl", "aria-labelledby": "wl-title" },
      el("span", { class: "wl__grab", "aria-hidden": "true" }), close, strip, body);
    dialog.addEventListener("close", onClose);
    // A tap on the backdrop (the dialog element itself, outside the card) closes it.
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
  }

  function showForm(values = {}) {
    const region = values.region ?? defaultRegion(navigator.languages);
    regionSelect = el("select", { class: "wl__cc", "aria-label": "Country" });
    for (const c of COUNTRIES) {
      regionSelect.append(el("option", { value: c.region, selected: c.region === region, text: `${c.region} +${c.code}` }));
    }
    emailInput = el("input", { type: "email", name: "email", autocomplete: "email", inputmode: "email",
      enterkeyhint: "next", placeholder: "you@email.com", required: true, "aria-describedby": "wl-err" });
    emailInput.value = values.email ?? "";
    phoneInput = el("input", { type: "tel", name: "phone", autocomplete: "tel", inputmode: "tel",
      enterkeyhint: "go", placeholder: "Optional", "aria-describedby": "wl-consent wl-err" });
    phoneInput.value = values.phone ?? "";
    consentLine = el("p", { class: "wl__consent", id: "wl-consent", text: CONSENT_TEXT, hidden: !phoneInput.value });
    errorLine = el("p", { class: "wl__err", id: "wl-err", role: "alert", hidden: true });
    goButton = el("button", { class: "wl__go", type: "submit", text: "Join Waitlist" });
    const emailRow = el("label", { class: "wl__row" }, el("span", { text: "Email" }), emailInput);
    const phoneRow = el("label", { class: "wl__row" }, el("span", { text: "Phone" }), regionSelect, phoneInput);
    form = el("form", { method: "post", novalidate: true },
      el("div", {},
        el("h2", { id: "wl-title", tabindex: "-1" }, document.createTextNode("Latent for Android,"), el("br"), el("em", { text: "January 2027." })),
        el("p", { class: "wl__sub", text: "Join and we'll tell you the day it's out." })),
      el("div", { class: "wl__group" }, emailRow, phoneRow),
      errorLine,
      el("p", { class: "wl__hint" },
        icon([{ fill: "currentColor", d: "M13 2 4 14h7l-1 8 9-12h-7z" }]),
        el("span", {}, document.createTextNode("For "), el("b", { text: "earliest access" }), document.createTextNode(", also enter your phone number."))),
      consentLine,
      el("div", { class: "wl__bot", id: "wl-bot" }),
      goButton,
      el("p", { class: "wl__fine" }, document.createTextNode("No spam. Only the Android launch. "), el("a", { href: "/privacy", text: "Privacy" })));
    body.replaceChildren(form);

    phoneInput.addEventListener("input", () => { consentLine.hidden = !phoneInput.value.trim(); });
    emailInput.addEventListener("blur", () => {
      const bad = emailInput.value.trim() && !looksLikeEmail(emailInput.value);
      emailRow.classList.toggle("bad", !!bad);
      showError(bad ? "That email doesn't look right." : "");
    });
    phoneInput.addEventListener("blur", () => {
      const bad = phoneInput.value.trim() && !toE164(regionSelect.value, phoneInput.value);
      phoneRow.classList.toggle("bad", !!bad);
      showError(bad ? "Check the number, or leave it blank." : "");
    });
    form.addEventListener("submit", (e) => { e.preventDefault(); submit(emailRow, phoneRow); });
    renderBotCheck();
  }

  function showError(message) {
    errorLine.textContent = message;
    errorLine.hidden = !message;
  }

  function showDone(email, hadPhone, values) {
    const sent = el("p", { class: "wl__sent" },
      icon([{ d: "M4 6h16v12H4z M4 7l8 6 8-6", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linejoin": "round" }]),
      el("span", {}, document.createTextNode("Confirmation on its way to"), el("b", { text: email })));
    const fix = el("button", { type: "button", class: "wl__link", text: "Wrong email?" });
    fix.addEventListener("click", () => { showForm(values); emailInput.focus(); });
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

  /* Turnstile: loaded on first open, rendered into the form, its token kept until used. */
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = el("script", { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", async: true });
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("turnstile"));
      document.head.append(s);
    });
  }
  function settleToken(token) {
    botToken = token;
    const waiting = tokenWaiters; tokenWaiters = [];
    waiting.forEach((w) => w(token));
  }
  function renderBotCheck() {
    botToken = null;
    loadTurnstile().then(() => {
      if (widgetId !== null) { try { window.turnstile.remove(widgetId); } catch { /* already gone */ } }
      widgetId = window.turnstile.render("#wl-bot", {
        sitekey: cfg.turnstile, theme: "dark", size: "flexible", appearance: "interaction-only", action: "android_waitlist",
        callback: settleToken,
        "expired-callback": () => { botToken = null; },
        "error-callback": () => settleToken(null),
      });
    }).catch(() => settleToken(null));
  }
  function tokenWithin(ms) {
    if (botToken) return Promise.resolve(botToken);
    return new Promise((resolve) => {
      tokenWaiters.push(resolve);
      setTimeout(() => resolve(botToken), ms);
    });
  }

  async function submit(emailRow, phoneRow) {
    if (goButton.disabled) return;
    const email = emailInput.value.trim();
    const phoneTyped = phoneInput.value.trim();
    const phone = phoneTyped ? toE164(regionSelect.value, phoneTyped) : null;
    if (!looksLikeEmail(email)) {
      emailRow.classList.add("bad");
      showError(email ? "That email doesn't look right." : "Add your email to join.");
      emailInput.focus();
      return;
    }
    if (phoneTyped && !phone) {
      phoneRow.classList.add("bad");
      showError("Check the number, or leave it blank.");
      phoneInput.focus();
      return;
    }
    showError("");
    goButton.disabled = true;
    goButton.replaceChildren(el("span", { class: "spin", "aria-hidden": "true" }), el("span", { text: "Joining…" }));
    const values = { email, phone: phoneTyped, region: regionSelect.value };
    const fail = (reason, status, message) => {
      track("android_waitlist_failed", { placement, reason, status: status ?? null });
      goButton.disabled = false;
      goButton.textContent = "Join Waitlist";
      showError(message);
      renderBotCheck();   // a token is single-use; the next try gets a fresh one
    };

    const token = await tokenWithin(8000);
    if (!token) return fail("bot_check", null, "We couldn't check this browser. Try again, or try another browser.");

    let res, json = null;
    try {
      res = await fetch(cfg.url + "/rest/v1/rpc/join_android_waitlist", {
        method: "POST",
        signal: AbortSignal.timeout(10000),
        headers: { apikey: cfg.key, Authorization: "Bearer " + cfg.key, "Content-Type": "application/json" },
        body: JSON.stringify({ p_email: email, p_phone: phone, p_country: phone ? regionSelect.value : null,
                               p_sms_consent: !!phone, p_bot_token: token }),
      });
      try { json = await res.json(); } catch { /* judged by status */ }
    } catch (e) {
      return fail(e?.name === "TimeoutError" ? "timeout" : "network", null, "Couldn't reach us. Check your connection and try again.");
    }
    botToken = null;
    const out = outcomeOf(res.status, json);
    if (out.ok) {
      track("android_waitlist_joined", { placement, has_phone: !!phone });
      showDone(email, !!phone, values);
      return;
    }
    if (out.reason === "rate_limited") return fail("rate_limited", null, "Lots of sign-ups from your network right now. Try again in a few minutes, or on mobile data.");
    if (out.reason === "invalid") return fail("invalid", null, "Something in the form doesn't look right. Check your email and number.");
    return fail("http", out.status, "Something went wrong on our side. Try again in a moment.");
  }

  function open(where, from) {
    if (!dialog) build();
    if (dialog.open) return;
    placement = where;
    opener = from ?? null;
    showForm();
    window.__lenis?.stop();
    dialog.classList.toggle("wl--still", reduce);
    dialog.showModal();
    // From a link: focus the title, so a phone keyboard does not jump up unasked.
    if (where === "link") dialog.querySelector("#wl-title").focus();
    else emailInput.focus();
    track("android_waitlist_opened", { placement });
  }

  function onClose() {
    window.__lenis?.start();
    if (widgetId !== null) { try { window.turnstile.remove(widgetId); } catch { /* already gone */ } widgetId = null; }
    if (new URL(location.href).searchParams.has("waitlist")) history.replaceState(history.state, "", withoutMarker(location.href));
    opener?.focus();
  }

  badges.forEach((b) => b.addEventListener("click", () => open(b.dataset.waitlist, b)));
  if (new URL(location.href).searchParams.get("waitlist") === "android") open("link");
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
