// The invite page's name check, run as written (`npm test`; Node 23.6+ strips the types).
// Invisible and composed characters are written as escapes, so an editor cannot fold them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { shownName } from "./inviterName.ts";

const shown = [
  ["Kai", "Kai"], ["Eddie", "Eddie"], ["Jos\u00E9", "Jos\u00E9"], ["Jose\u0301", "Jos\u00E9"],
  ["Zo\u00EB", "Zo\u00EB"], ["O\u2019Neil", "O\u2019Neil"], ["Mary-Jane", "Mary-Jane"],
  ["\uFF2D\uFF41\uFF59\uFF41", "Maya"], ["Kai Lee", "Kai"], ["Mu\u00F1oz", "Mu\u00F1oz"],
  ["\u0110\u1EE9c", "\u0110\u1EE9c"], ["Nguy\u1EC5n", "Nguy\u1EC5n"], ["S\u00F8ren", "S\u00F8ren"],
  ["I\u015F\u0131l", "I\u015F\u0131l"], ["\u0141ukasz", "\u0141ukasz"], ["\u00C6sa", "\u00C6sa"],
  ["\u0218tefan", "\u0218tefan"], ["\u021Aurcanu", "\u021Aurcanu"], ["\u018Fli", "\u018Fli"],
  ["Anna", "Anna"],
  ["\uBBFC\uC9C0", "\uBBFC\uC9C0"], ["\uBBFC\uC9C0\u91D1", "\uBBFC\uC9C0\u91D1"],
  ["\u3055\u304F\u3089", "\u3055\u304F\u3089"], ["\u5927\u7FD4", "\u5927\u7FD4"],
  ["\u30B1\u30FC\u30BF", "\u30B1\u30FC\u30BF"], ["\u5C71\u7530\u3000\u592A\u90CE", "\u5C71\u7530"],
  // Only the first word is ever shown, so a sentence is cut to a harmless word.
  ["Claim\u00A0$500\u00A0at\u00A0evil.example", "Claim"],
];

const plain = [
  // Not a name: symbols, addresses, blanks, invisibles, runs, length.
  "$500", "Claim$500", "evil.example", "\u202Eevil", "\u200B", "", "  ", "B" + "a".repeat(24),
  "\u3164", "\u3164\u3164", "A\u115F", "Kai\u17B4\u17B5", "K-----------------------", "Kai'", "-Kai",
  "\u30FC".repeat(24), "\u30FC\u30B1", "\u30FD\u30FD\u30FD", "\u3005\u3005", "\u4E00".repeat(24),
  "\u4E28".repeat(10), "l".repeat(24), "I".repeat(24), "\u534D", "\u5350\u5350\u5350",
  "\u314B\u314B", "\u3131\uAC00", "\u3131".repeat(12), "\u3161\u3161\u3161\u3161",
  42, null, undefined,
  // Marks that decorate or stack, written apart or built into the letter: towers, enclosing,
  // underline, strike-through, marks from another script.
  "a" + "\u0301".repeat(20), "\u0301abc", "x\u0300\u0301\u0302", "a\u0300\u0301\u0302",
  "\u01D8\u0300\u0302", "\u00E3\u0303\u0303", "K\u20DEa\u20DEi\u20DE", "K\u20E0ai",
  "K\u0332a\u0332i\u0332", "K\u0331ai", "\u1E34\u1E3B\u1E49\u1E6F", "\u0201na", "\u1E01na",
  "K\u0336a\u0336i\u0336", "Ka\u035Ci", "Ka\u064Bi", "K\u1CD0ai",
  "Latent\u0E31", "K\u093Ca\u0901i", "\u3055\u304F\u3089\u0301",
  // Our own name, however it is dressed in Latin.
  "Latent", "\uFF2C\uFF21\uFF34\uFF25\uFF2E\uFF34", "Latent\u034F", "Latent\uFE0F",
  "L\u0251tent", "\u029Fa\u1D1Bent", "La\u0323tent", "L-a-t-e-n-t", "Latent\u2019s", "Latent-Team",
  "LatentHQ", "\u0141atent", "La\u0167ent", "La\u01ADent", "La\u0236ent", "\u019Aatent", "\u01C0atent",
  "\u2C62atent", "Iatent", "\u0131atent", "La\u0167en\u0167", "Lat\u025Bnt",
  // Writing systems the page does not name (Eddie, 2026-12-03), look-alikes of Latent included.
  "L\u0430tent", "\u0399\u0391\u03A4\u0395\u039D\u03A4", "\u039B\u0391\u03A4\u0395\u039D\u03A4",
  "\u0414\u043C\u0438\u0442\u0440\u0438\u0439", "\u039D\u03AF\u03BA\u03BF\u03C2", "\u0645\u062D\u0645\u062F",
  "\u05D3\u05D5\u05D3", "\u092A\u094D\u0930\u093F\u092F\u093E", "\u0E2A\u0E21\u0E0A\u0E32\u0E22",
  "\u09B0\u09B9\u09BF\u09AE", "\u041A\u0489\u0430\u0489\u0439\u0489",
];

test("names in the page's writing systems are shown", () => {
  for (const [input, want] of shown) assert.equal(shownName(input), want, JSON.stringify(input));
});

test("anything else keeps the plain heading", () => {
  for (const input of plain) assert.equal(shownName(input), null, JSON.stringify(input));
});
