import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

const nodeBundle = new URL("../dist/node/promise.js", import.meta.url);
const browserDirectory = new URL("../dist/browser/", import.meta.url);

test("Node bundle exposes a static xmldom import for esbuild/SEA", async () => {
  const source = await readFile(nodeBundle, "utf8");
  assert.match(source, /import(?:\s+.+?\s+from)?\s*['"]@xmldom\/xmldom['"]/);
  assert.doesNotMatch(source, /import\(moduleName\)/);
});

test("browser bundles exclude the Node XML parser", async () => {
  const files = await readdir(fileURLToPath(browserDirectory));
  const sources = await Promise.all(files.filter((file) => file.endsWith(".js"))
    .map((file) => readFile(new URL(file, browserDirectory), "utf8")));
  assert.doesNotMatch(sources.join("\n"), /@xmldom\/xmldom/);
});
