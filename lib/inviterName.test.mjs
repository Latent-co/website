// The invite page's name check, run as written (`npm test`; Node 23.6+ strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import { shownName } from "./inviterName.ts";

const shown = {
  Kai: "Kai", Eddie: "Eddie", "민지": "민지", "José": "José", "Zoë": "Zoë",
  "José": "José", "O’Neil": "O’Neil", "Mary-Jane": "Mary-Jane", "Ｍａｙａ": "Maya",
  "さくら": "さくら", "大翔": "大翔", "Дмитрий": "Дмитрий", "Νίκος": "Νίκος",
};
const plain = [
  "Claim $500 at evil.example", "‮evil", "​", "", "  ",
  "B" + "a".repeat(24), "evil.example", "a" + "́".repeat(20), "́abc",
  "Latent", "ＬＡＴＥＮＴ", "Lаtent", "x̀́̂", "ㅤ", "ㅤㅤ",
  "Aᅟ", "Kai Lee", 42, null, undefined,
];

test("plain first names are shown", () => {
  for (const [input, want] of Object.entries(shown)) assert.equal(shownName(input), want, input);
});

test("anything else keeps the plain heading", () => {
  for (const input of plain) assert.equal(shownName(input), null, JSON.stringify(input));
});
