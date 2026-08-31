import assert from "node:assert/strict";
import test from "node:test";
import { DOMParser } from "@xmldom/xmldom";

import createFactory, {
  CANONICALISATION,
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS
} from "../src/index.js";

const canonicalise = (canonicaliser, input) => new Promise((resolve, reject) => {
  canonicaliser.canonicalise(input, (error, result) => error ? reject(error) : resolve(result));
});

test("canonicalise accepts XML strings in Node without caller parsing", async () => {
  const canonicaliser = createFactory().createCanonicaliser(EXCLUSIVE_CANONICALISATION_WITH_COMMENTS);
  assert.equal(
    await canonicalise(canonicaliser, "<doc z=\"2\" a=\"1\">hello<!-- comment --></doc>"),
    '<doc a="1" z="2">hello<!-- comment --></doc>'
  );
});

test("canonicalise retains support for caller-provided DOM nodes", async () => {
  const document = new DOMParser().parseFromString("<doc>hello</doc>", "application/xml");
  const canonicaliser = createFactory().createCanonicaliser(CANONICALISATION);
  assert.equal(await canonicalise(canonicaliser, document.documentElement), "<doc>hello</doc>");
});

test("canonicalise reports invalid XML strings through its callback", async () => {
  const canonicaliser = createFactory().createCanonicaliser(CANONICALISATION);
  await assert.rejects(canonicalise(canonicaliser, "<doc>"), /Invalid XML/);
});
