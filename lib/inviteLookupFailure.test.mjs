// When the invite page reports a failed inviter lookup (`npm test`; Node 23.6+ strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import { lookupFailure } from "./inviteLookupFailure.ts";

const quiet = { timedOut: false, left: false, wasHidden: false };

test("a refusal from the server is always sent", () => {
  assert.deepEqual(lookupFailure({ ...quiet, status: 401 }), { reason: "http", status: 401 });
  assert.deepEqual(lookupFailure({ ...quiet, status: 404, wasHidden: true, left: true }),
                   { reason: "http", status: 404 });
});

test("no answer while the page stayed in view is sent", () => {
  assert.deepEqual(lookupFailure({ ...quiet, timedOut: true }), { reason: "timeout" });
  assert.deepEqual(lookupFailure(quiet), { reason: "no_answer" });
});

test("no answer after the page was hidden or left is the page working", () => {
  assert.equal(lookupFailure({ ...quiet, timedOut: true, wasHidden: true }), null);
  assert.equal(lookupFailure({ ...quiet, wasHidden: true }), null);
  assert.equal(lookupFailure({ ...quiet, left: true }), null);
});
