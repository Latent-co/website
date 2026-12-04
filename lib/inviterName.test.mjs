// The invite page's name check, run as written (`npm test`; Node 23.6+ strips the types).
// Invisible and composed characters are written as escapes, so an editor cannot fold them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { shownName } from "./inviterName.ts";

const shown = [
  ["Kai", "Kai"], ["Eddie", "Eddie"], ["Jos\u00E9", "Jos\u00E9"], ["Jose\u0301", "Jos\u00E9"],
  ["Zo\u00EB", "Zo\u00EB"], ["O\u2019Neil", "O\u2019Neil"], ["Mary-Jane", "Mary-Jane"],
  ["\uFF2D\uFF41\uFF59\uFF41", "Maya"], ["Kai Lee", "Kai"], ["\u5C71\u7530\u3000\u592A\u90CE", "\u5C71\u7530"],
  ["\uBBFC\uC9C0", "\uBBFC\uC9C0"], ["\u3055\u304F\u3089", "\u3055\u304F\u3089"], ["\u5927\u7FD4", "\u5927\u7FD4"],
  ["\u0414\u043C\u0438\u0442\u0440\u0438\u0439", "\u0414\u043C\u0438\u0442\u0440\u0438\u0439"],
  ["\u039D\u03AF\u03BA\u03BF\u03C2", "\u039D\u03AF\u03BA\u03BF\u03C2"],
  ["\u0645\u062D\u0645\u062F", "\u0645\u062D\u0645\u062F"], ["\u05D3\u05D5\u05D3", "\u05D3\u05D5\u05D3"],
  ["\u092A\u094D\u0930\u093F\u092F\u093E", "\u092A\u094D\u0930\u093F\u092F\u093E"],
  ["\u0E2A\u0E21\u0E0A\u0E32\u0E22", "\u0E2A\u0E21\u0E0A\u0E32\u0E22"],
  ["\u09B0\u09B9\u09BF\u09AE", "\u09B0\u09B9\u09BF\u09AE"], ["\uBBFC\uC9C0\u91D1", "\uBBFC\uC9C0\u91D1"],
  // Only the first word is ever shown, so a sentence is cut to a harmless word.
  ["Claim\u00A0$500\u00A0at\u00A0evil.example", "Claim"],
];
const plain = [
  "$500", "Claim$500", "evil.example", "\u202Eevil", "\u200B", "", "  ", "B" + "a".repeat(24),
  "a" + "\u0301".repeat(20), "\u0301abc", "x\u0300\u0301\u0302",
  "\u3164", "\u3164\u3164", "A\u115F", "Kai\u17B4\u17B5",
  "Latent", "\uFF2C\uFF21\uFF34\uFF25\uFF2E\uFF34", "L\u0430tent", "Latent\u034F", "Latent\uFE0F",
  "L\u0251tent", "\u029Fa\u1D1Bent", "La\u0323tent", "L-a-t-e-n-t", "Latent\u2019s", "Latent-Team", "LatentHQ",
  "K-----------------------", "Kai'", "-Kai", "Latent\u0E31", "K\u093Ca\u0901i",
  "\u0141atent", "La\u0167ent", "La\u01ADent", "La\u0236ent", "\u019Aatent", "\u01C0atent", "\u2C62atent",
  "Iatent", "K\u20DEa\u20DEi\u20DE", "K\u20E0ai", "K\u0336a\u0336i\u0336", "Ka\u064Bi", "K\u1CD0ai",
  "\u0141ukasz",
  42, null, undefined,
];

test("plain first names are shown", () => {
  for (const [input, want] of shown) assert.equal(shownName(input), want, JSON.stringify(input));
});

test("anything else keeps the plain heading", () => {
  for (const input of plain) assert.equal(shownName(input), null, JSON.stringify(input));
});
