import assert from "node:assert/strict";
import test from "node:test";

import createCallbackFactory, {
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS
} from "../src/callback.js";

test("callback entry remains available as a compatibility adapter", async () => {
  const canonicaliser = createCallbackFactory()
    .createCanonicaliser(EXCLUSIVE_CANONICALISATION_WITH_COMMENTS);
  const result = await new Promise((resolve, reject) => {
    canonicaliser.canonicalise("<doc><!-- comment --></doc>", (error, value) => {
      if (error) reject(error);
      else resolve(value);
    });
  });
  assert.equal(result, "<doc><!-- comment --></doc>");
});
