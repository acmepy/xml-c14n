import assert from "node:assert/strict";
import test from "node:test";
import { DOMParser } from "@xmldom/xmldom";

import createFactory, {
  CANONICALISATION,
  CANONICALISATION_WITH_COMMENTS
} from "../src/index.js";

const parse = (xml) => new DOMParser().parseFromString(xml, "application/xml");
const canonicalise = (canonicaliser, node) => new Promise((resolve, reject) => {
  canonicaliser.canonicalise(node, (error, result) => error ? reject(error) : resolve(result));
});

test("registers Canonical XML 1.0 URI variants", async () => {
  const factory = createFactory();
  const plain = factory.createCanonicaliser(CANONICALISATION);
  const withComments = factory.createCanonicaliser(CANONICALISATION_WITH_COMMENTS);
  assert.equal(plain.name(), CANONICALISATION);
  assert.equal(withComments.name(), CANONICALISATION_WITH_COMMENTS);

  const document = parse("<doc><!-- comment --></doc>");
  assert.equal(await canonicalise(plain, document), "<doc></doc>");
  assert.equal(await canonicalise(withComments, document), "<doc><!-- comment --></doc>");
});

test("includes inherited namespaces and xml attributes for an apex element", async () => {
  const document = parse('<outer xmlns:p="urn:p" xmlns:q="urn:q" xml:lang="es" xml:space="preserve"><p:child q:value="v"/></outer>');
  const child = document.documentElement.firstChild;
  const result = await canonicalise(
    createFactory().createCanonicaliser(CANONICALISATION),
    child
  );
  assert.equal(
    result,
    '<p:child xmlns:p="urn:p" xmlns:q="urn:q" xml:lang="es" xml:space="preserve" q:value="v"></p:child>'
  );
});

test("orders namespaces and attributes according to Canonical XML 1.0", async () => {
  const document = parse('<p:root xmlns:z="urn:z" xmlns:p="urn:p" z:z="z" plain="plain" p:a="a"/>');
  const result = await canonicalise(
    createFactory().createCanonicaliser(CANONICALISATION),
    document.documentElement
  );
  assert.equal(result, '<p:root xmlns:p="urn:p" xmlns:z="urn:z" plain="plain" p:a="a" z:z="z"></p:root>');
});

test("renders default namespace resets and rejects relative namespace URIs", async () => {
  const canonicaliser = createFactory().createCanonicaliser(CANONICALISATION);
  const reset = parse('<root xmlns="urn:outer"><child xmlns=""/></root>');
  assert.equal(await canonicalise(canonicaliser, reset), '<root xmlns="urn:outer"><child xmlns=""></child></root>');

  const relative = parse('<p:root xmlns:p="relative"/>');
  await assert.rejects(canonicalise(canonicaliser, relative), /relative namespace URI/);
});
