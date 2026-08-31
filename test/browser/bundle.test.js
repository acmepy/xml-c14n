import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const bundle = await readFile(fileURLToPath(new URL("../../dist/xml-c14n.js", import.meta.url)));

async function serveBundle() {
  const server = createServer((request, response) => {
    if (request.url === "/dist/xml-c14n.js") {
      response.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
      response.end(bundle);
      return;
    }
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end("<!doctype html><title>xml-c14n browser test</title>");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return { server, url: `http://127.0.0.1:${port}` };
}

test("Rollup ESM bundle canonicalises a native browser DOM", async (context) => {
  const { server, url } = await serveBundle();
  context.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const browser = await chromium.launch({ headless: true });
  context.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(url);
  const result = await page.evaluate(async () => {
    const module = await import("/dist/xml-c14n.js");
    const document = new DOMParser().parseFromString(
      '<p:root xmlns:p="urn:test" p:value="&amp;&lt;">hello<!-- note --></p:root>',
      "application/xml"
    );
    const canonicaliser = module.default().createCanonicaliser(module.EXCLUSIVE_CANONICALISATION_WITH_COMMENTS);
    return new Promise((resolve, reject) => canonicaliser.canonicalise(
      document.documentElement,
      (error, value) => error ? reject(error.message) : resolve(value)
    ));
  });
  assert.equal(result, '<p:root xmlns:p="urn:test" p:value="&amp;&lt;">hello<!-- note --></p:root>');
});

test("Rollup ESM bundle supports inclusive Canonical XML 1.0", async (context) => {
  const { server, url } = await serveBundle();
  context.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const browser = await chromium.launch({ headless: true });
  context.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(url);
  const result = await page.evaluate(async () => {
    const module = await import("/dist/xml-c14n.js");
    const document = new DOMParser().parseFromString(
      '<outer xmlns:p="urn:test" xml:lang="es"><p:child/></outer>',
      "application/xml"
    );
    const canonicaliser = module.default().createCanonicaliser(module.CANONICALISATION);
    return new Promise((resolve, reject) => canonicaliser.canonicalise(
      document.documentElement.firstChild,
      (error, value) => error ? reject(error.message) : resolve(value)
    ));
  });
  assert.equal(result, '<p:child xmlns:p="urn:test" xml:lang="es"></p:child>');
});

test("Rollup ESM bundle accepts XML strings through the native DOMParser", async (context) => {
  const { server, url } = await serveBundle();
  context.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const browser = await chromium.launch({ headless: true });
  context.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(url);
  const result = await page.evaluate(async () => {
    const module = await import("/dist/xml-c14n.js");
    const canonicaliser = module.default().createCanonicaliser(module.CANONICALISATION_WITH_COMMENTS);
    return new Promise((resolve, reject) => canonicaliser.canonicalise(
      "<doc><!-- comment --></doc>",
      (error, value) => error ? reject(error.message) : resolve(value)
    ));
  });
  assert.equal(result, "<doc><!-- comment --></doc>");
});
