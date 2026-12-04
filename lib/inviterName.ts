// Which inviter name the invite page may show (app/i/[code]/InviteHeading.tsx).
//
// A display name is free text, capped only in length, and the page shows it large on our own
// domain. Filtering out bad names is an arms race: stacked accents, blank or invisible letters,
// web addresses, look-alike letters. So it admits only what plainly reads as a first name, and
// anything else keeps the plain "You're invited" heading. Losing an unusual name there costs
// nothing; showing a crafted one costs trust.

// Letters of one writing system each. Japanese mixes three in ordinary names and Korean names
// can carry Hanja, so each is one entry. A name whose letters span two entries ("Latent" with a
// Cyrillic a in it) is refused. Latin leaves out the phonetic alphabets (IPA, small capitals,
// Latin Extended-D), which no name needs and which hold look-alikes of plain letters.
const SCRIPTS = [
  /^(?![\u0250-\u02AF\u1D00-\u1DBF\uA720-\uA7FF])\p{Script=Latin}$/u,
  /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u30FC]$/u,
  /^[\p{Script=Hangul}\p{Script=Han}]$/u,
  /^\p{Script=Cyrillic}$/u,
  /^\p{Script=Greek}$/u,
  /^\p{Script=Arabic}$/u,
  /^\p{Script=Hebrew}$/u,
  /^\p{Script=Devanagari}$/u,
  /^\p{Script=Bengali}$/u,
  /^\p{Script=Tamil}$/u,
  /^\p{Script=Telugu}$/u,
  /^\p{Script=Gujarati}$/u,
  /^\p{Script=Thai}$/u,
  /^\p{Script=Lao}$/u,
  /^\p{Script=Khmer}$/u,
  /^\p{Script=Georgian}$/u,
  /^\p{Script=Armenian}$/u,
];

// A letter first; at most two marks on any letter, so none stack into a tower; an apostrophe or
// hyphen only between letters; 24 letters at most. No dot or space, so it never reads as an
// address or a sentence.
const SHAPE = /^\p{L}\p{M}{0,2}(?:['\u2019-]?\p{L}\p{M}{0,2}){0,23}$/u;

// Characters that draw nothing (variation selectors, joiners, Hangul fillers and the like):
// they would hide content or a blank inside an otherwise good name.
const INVISIBLE = /\p{Default_Ignorable_Code_Point}/u;

// The one mark Latin names use: an ordinary accent (U+0300 to U+036F), not the strike-through and
// slash overlays inside that block (U+0334 to U+0338). Any other script's marks must be its own.
const LATIN_ACCENT = /^(?![\u0334-\u0338])[\u0300-\u036F]$/u;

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
  const script = SCRIPTS.find((s) => letters.every((letter) => s.test(letter)));
  if (!script) return null;
  const latin = script === SCRIPTS[0];
  // A mark belongs to its letters' script (an ordinary accent, for Latin): no Thai vowel on
  // Latin, no enclosing circle or strike-through on anything.
  if (!marks.every((m) => (latin ? LATIN_ACCENT : script).test(m))) return null;
  // What the name reads as with its accents, separators and case taken off.
  const skeleton = name.normalize("NFKD").replace(/[\p{M}'\u2019-]/gu, "").toLowerCase();
  // A Latin name is plain a to z underneath. Letters with a built-in stroke or hook (\u0141,
  // \u0167) do not come apart into a letter and an accent, and they are where the look-alikes
  // live; their names keep the plain heading.
  if (latin && !/^[a-z]+$/.test(skeleton)) return null;
  // Never our own name, however it is dressed (a capital I reads as an l).
  if (skeleton.replace(/i/g, "l").includes("latent")) return null;
  return name;
}
