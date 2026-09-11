import alias from "@rollup/plugin-alias";
import { fileURLToPath } from "node:url";

const browserDomInput = fileURLToPath(new URL("./src/dom-input-browser.js", import.meta.url));
const input = {
  promise: "src/promise.js",
  callback: "src/callback.js"
};

export default [{
  input,
  external: ["@xmldom/xmldom"],
  output: {
    dir: "dist/node",
    entryFileNames: "[name].js",
    format: "es",
    sourcemap: true
  }
}, {
  input,
  plugins: [alias({ entries: [{ find: "./dom-input.js", replacement: browserDomInput }] })],
  output: {
    dir: "dist/browser",
    entryFileNames: "[name].js",
    format: "es",
    sourcemap: true
  }
}];
