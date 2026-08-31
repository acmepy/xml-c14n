import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DOMParser } from "@xmldom/xmldom";

import createFactory, {
  EXCLUSIVE_CANONICALISATION,
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS
} from "../src/index.js";

const parse = (xml) => new DOMParser().parseFromString(xml, "application/xml");
const canonicalise = (canonicaliser, node) => new Promise((resolve, reject) => {
  canonicaliser.canonicalise(node, (error, result) => error ? reject(error) : resolve(result));
});

test("factory remains compatible with invocation and registration APIs", () => {
  const invoked = createFactory();
  const constructed = new createFactory();
  assert.equal(typeof invoked.createCanonicaliser, "function");
  assert.equal(typeof constructed.createCanonicaliser, "function");

  const implementation = (options) => ({ options });
  assert.equal(invoked.registerAlgorithm("urn:test", implementation), invoked);
  assert.equal(invoked.getAlgorithm("urn:test"), implementation);
  assert.deepEqual(invoked.createCanonicaliser("urn:test", { enabled: true }), { options: { enabled: true } });
  assert.throws(() => invoked.createCanonicaliser("urn:missing"), /No canonicalisation algorithm/);
});

test("uses the reference small.xml fixture and honours comment variants", async () => {
  const xml = await readFile(new URL("./fixtures/reference/small.xml", import.meta.url), "utf8");
  const document = parse(xml);
  const factory = createFactory();
  const withoutComments = factory.createCanonicaliser(EXCLUSIVE_CANONICALISATION);
  const withComments = factory.createCanonicaliser(EXCLUSIVE_CANONICALISATION_WITH_COMMENTS);

  assert.equal(await canonicalise(withoutComments, document.documentElement), "<doc>Hello, world!</doc>");
  assert.equal(await canonicalise(withComments, document.documentElement), "<doc>Hello, world!<!-- Comment 1 --></doc>");
  assert.equal(withComments.name(), EXCLUSIVE_CANONICALISATION_WITH_COMMENTS);
});

test("uses the reference prefix-redefinition.xml fixture", async () => {
  const xml = await readFile(new URL("./fixtures/reference/prefix-redefinition.xml", import.meta.url), "utf8");
  const result = await canonicalise(
    createFactory().createCanonicaliser(EXCLUSIVE_CANONICALISATION),
    parse(xml).documentElement
  );
  assert.equal(result, [
    '<p0:a xmlns:p0="ns1">',
    '  <p0:a></p0:a>',
    '  <p0:a></p0:a>',
    '  <p0:a></p0:a>',
    '  <p0:a xmlns:p0="ns2"></p0:a>',
    '  <p0:a xmlns:p0="ns3"></p0:a>',
    '  <p0:a></p0:a>',
    '  <p0:a></p0:a>',
    '</p0:a>'
  ].join("\n"));
});

test("runs the original example.xml flow with the WithComments algorithm", async () => {
  const xml = await readFile(new URL("./fixtures/reference/example.xml", import.meta.url), "utf8");
  const canonicaliser = createFactory().createCanonicaliser(EXCLUSIVE_CANONICALISATION_WITH_COMMENTS);
  const result = await canonicalise(canonicaliser, parse(xml).documentElement);

  assert.match(result, /^<samlp:AuthnRequest xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"/);
  assert.match(result, /<saml:Issuer xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"/);
  assert.match(result, /<samlp:IDPEntry Loc="http:\/\/www\.sun\.com" Name="SAML TEST" ProviderID="http:\/\/www\.sp1\.org">\s*<\/samlp:IDPEntry>/);
  assert.match(result, /<\/samlp:AuthnRequest>$/);
  assert.equal(await canonicalise(canonicaliser, parse(result).documentElement), result);
});

test("canonicalises attributes, namespace declarations, text, and inclusive namespaces", async () => {
  const document = parse('<root xmlns="urn:default" xmlns:z="urn:z" xmlns:a="urn:a" z:b="2" a:c="1"/>');
  const root = document.documentElement;
  root.setAttribute("plain", '"&<\t\n\r');
  root.appendChild(document.createTextNode("x&<>\r"));
  const canonicaliser = createFactory().createCanonicaliser(EXCLUSIVE_CANONICALISATION, {
    inclusiveNamespaces: ["z"]
  });
  assert.equal(
    await canonicalise(canonicaliser, root),
    '<root xmlns="urn:default" xmlns:a="urn:a" xmlns:z="urn:z" plain="&quot;&amp;&lt;&#x9;&#xA;&#xD;" a:c="1" z:b="2">x&amp;&lt;&gt;&#xD;</root>'
  );
});

test("resets a rendered default namespace for an unqualified descendant", async () => {
  const document = parse('<root xmlns="urn:outer"><child xmlns=""/></root>');
  const result = await canonicalise(
    createFactory().createCanonicaliser(EXCLUSIVE_CANONICALISATION),
    document.documentElement
  );
  assert.equal(result, '<root xmlns="urn:outer"><child xmlns=""></child></root>');
});

test("canonicalise reports invalid input through its asynchronous callback", async () => {
  const canonicaliser = createFactory().createCanonicaliser(EXCLUSIVE_CANONICALISATION);
  await assert.rejects(canonicalise(canonicaliser, null), /DOM node is required/);
});
