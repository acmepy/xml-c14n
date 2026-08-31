/** Base class retained for API compatibility with xml-c14n. */
export default class Algorithm {
  constructor(options = {}) {
    this.options = options;
  }

  name() {
    return "";
  }

  canonicalise(_node, callback) {
    queueTask(() => callback(new Error("Algorithm.canonicalise must be implemented")));
  }
}

export function queueTask(callback) {
  if (typeof queueMicrotask === "function") {
    queueMicrotask(callback);
    return;
  }
  Promise.resolve().then(callback);
}
