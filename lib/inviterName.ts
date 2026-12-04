// Which inviter name the invite page may show (app/i/[code]/InviteHeading.tsx).
//
// A display name is free text, capped only in length, and the page shows it large on our own
// domain. Filtering out bad names is an arms race: stacked accents, blank letters, web
// addresses, look-alike letters from another alphabet. So it admits only what plainly reads as
// a first name, and anything else keeps the plain "You're invited" heading. Losing an
// unusual name there costs nothing.

// Letters of one writing system each. Japanese mixes three of them in ordinary names, so it is
// one entry. A name whose letters span two entries ("Lаtent" with a Cyrillic а) is refused, which
// is what stops a look-alike of a Latin word.
const SCRIPTS = [
  /\p{Script=Latin}/u,
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/u,
  /\p{Script=Hangul}/u,
  /\p{Script=Cyrillic}/u,
  /\p{Script=Greek}/u,
  /\p{Script=Arabic}/u,
  /\p{Script=Hebrew}/u,
  /\p{Script=Devanagari}/u,
  /\p{Script=Thai}/u,
];

// Letters that draw nothing (Hangul fillers), which would leave a blank where the name goes.
const BLANK = /[ᅟᅠㅤﾠ]/u;

// A letter first; at most two accent marks on any letter, so none stack into a tower; then
// letters, apostrophes and hyphens; 24 in all. No dot or space, so it never reads as an address
// or a sentence.
const SHAPE = /^\p{L}\p{M}{0,2}(?:\p{L}\p{M}{0,2}|['’-]){0,23}$/u;

/** The name to show for the lookup's `inviter`, or null for the plain heading. */
export function shownName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  // Full-width and other compatibility forms fold into the plain letters first.
  const name = raw.normalize("NFKC").trim();
  if (!SHAPE.test(name) || BLANK.test(name)) return null;
  const letters = Array.from(name.replace(/[\p{M}'’-]/gu, ""));
  if (!SCRIPTS.some((script) => letters.every((letter) => script.test(letter)))) return null;
  if (name.toLowerCase() === "latent") return null;
  return name;
}
