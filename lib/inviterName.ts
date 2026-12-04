// Which inviter name the invite page may show (app/i/[code]/InviteHeading.tsx).
//
// A display name is free text, capped only in length, and the page shows it large on our own
// domain. Every filter for "safe" names over all of Unicode kept losing to look-alike letters
// and decorative marks, so the page shows a name only in the writing systems of the audience
// it serves (English, Spanish, Korean) and that cannot fake Latin letters: Latin, Hangul
// (with Hanja), and Japanese or Chinese. Anything else keeps the plain "You're invited"
// heading (Eddie, 2026-12-03). Losing those names there costs nothing; showing a crafted one
// costs trust.

const LATIN = /^\p{Script=Latin}$/u;
const JAPANESE = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u30FC]$/u;
const KOREAN = /^[\p{Script=Hangul}\p{Script=Han}]$/u;

// A letter first, then letters with an apostrophe or hyphen only between them, 24 letters at
// most. No dot or space, so it never reads as an address or a sentence.
const SHAPE = /^\p{L}\p{M}{0,2}(?:['\u2019-]?\p{L}\p{M}{0,2}){0,23}$/u;

// Characters that draw nothing (variation selectors, joiners, Hangul fillers and the like).
const INVISIBLE = /\p{Default_Ignorable_Code_Point}/u;

// The accents Latin names use, when no single letter carries them (most come composed): grave,
// acute, circumflex, tilde, macron, breve, dot above, diaeresis, hook above, ring, double
// acute, caron, horn, dot below, cedilla, ogonek. No underline, overline, strike-through or
// enclosing mark. Hangul and Japanese names come composed, so they take none.
const ACCENT = /^[\u0300-\u0304\u0306-\u030C\u031B\u0323\u0327\u0328]$/u;

// Latin letters that do not come apart into a plain letter and an accent, read as the plain
// letters they stand for, so their names still show and still meet the "Latent" check.
const FOLD: Record<string, string> = {
  "\u0111": "d", "\u00F0": "d", "\u00F8": "o", "\u0153": "oe", "\u00E6": "ae", "\u0131": "i",
  "\u0142": "l", "\u00DF": "ss", "\u00FE": "th", "\u0127": "h", "\u0167": "t",
};

/** The name to show for the lookup's `inviter`, or null for the plain heading. */
export function shownName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  // Compatibility forms (full-width letters) fold into plain ones, and that makes an IME's
  // full-width space a plain one: the server splits on ASCII spaces only, so the first word is
  // taken here too.
  const name = raw.normalize("NFKC").trim().split(/\s+/u)[0];
  if (!SHAPE.test(name) || INVISIBLE.test(name)) return null;
  const chars = Array.from(name);
  const letters = chars.filter((c) => /\p{L}/u.test(c));
  const marks = chars.filter((c) => /\p{M}/u.test(c));
  if (letters.every((c) => JAPANESE.test(c)) || letters.every((c) => KOREAN.test(c))) {
    return marks.length === 0 ? name : null;
  }
  if (!letters.every((c) => LATIN.test(c)) || !marks.every((m) => ACCENT.test(m))) return null;
  // Underneath, a Latin name is plain a to z: letters with a built-in stroke or hook that the
  // fold does not know (the phonetic alphabets, small capitals) are where look-alikes live.
  const skeleton = Array.from(name.normalize("NFKD").toLowerCase())
    .map((c) => FOLD[c] ?? c)
    .join("")
    .replace(/[\p{M}'\u2019-]/gu, "");
  if (!/^[a-z]+$/.test(skeleton)) return null;
  // Never our own name, however it is dressed (a capital I reads as an l).
  if (skeleton.replace(/i/g, "l").includes("latent")) return null;
  return name;
}
