export default {
  input: {
    promise: "src/promise.js",
    callback: "src/callback.js"
  },
  output: {
    dir: "dist",
    entryFileNames: "[name].js",
    format: "es",
    sourcemap: true
  }
};
