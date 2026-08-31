import createPromiseFactory, {
  CANONICALISATION,
  CANONICALISATION_WITH_COMMENTS,
  Canonicalisation,
  EXCLUSIVE_CANONICALISATION,
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS,
  ExclusiveCanonicalisation
} from "./index.js";

const builtInAlgorithms = Object.freeze({
  [EXCLUSIVE_CANONICALISATION]: (options) => adapt(createPromiseFactory().createCanonicaliser(EXCLUSIVE_CANONICALISATION, options)),
  [EXCLUSIVE_CANONICALISATION_WITH_COMMENTS]: (options) => adapt(createPromiseFactory().createCanonicaliser(EXCLUSIVE_CANONICALISATION_WITH_COMMENTS, options)),
  [CANONICALISATION]: (options) => adapt(createPromiseFactory().createCanonicaliser(CANONICALISATION, options)),
  [CANONICALISATION_WITH_COMMENTS]: (options) => adapt(createPromiseFactory().createCanonicaliser(CANONICALISATION_WITH_COMMENTS, options))
});

/** Compatibility factory for callback-based consumers. */
function CallbackCanonicalisationFactory() {
  if (!new.target) return new CallbackCanonicalisationFactory();
  this.algorithms = Object.create(builtInAlgorithms);
}

CallbackCanonicalisationFactory.prototype.registerAlgorithm = function registerAlgorithm(uri, implementation) {
  this.algorithms[uri] = implementation;
  return this;
};

CallbackCanonicalisationFactory.prototype.getAlgorithm = function getAlgorithm(uri) {
  return this.algorithms[uri];
};

CallbackCanonicalisationFactory.prototype.createCanonicaliser = function createCanonicaliser(uri, options) {
  const implementation = this.getAlgorithm(uri);
  if (typeof implementation !== "function") {
    throw new Error(`No canonicalisation algorithm is registered for ${uri}`);
  }
  return implementation(options);
};

function adapt(canonicaliser) {
  const callbackCanonicaliser = Object.create(canonicaliser);
  callbackCanonicaliser.canonicalise = function canonicalise(input, callback) {
    if (typeof callback !== "function") {
      throw new TypeError("canonicalise requires a callback");
    }
    Promise.resolve()
      .then(() => canonicaliser.canonicalise(input))
      .then((result) => callback(null, result), (error) => callback(error));
  };
  return callbackCanonicaliser;
}

export {
  CANONICALISATION,
  CANONICALISATION_WITH_COMMENTS,
  Canonicalisation,
  EXCLUSIVE_CANONICALISATION,
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS,
  ExclusiveCanonicalisation
};
export default CallbackCanonicalisationFactory;
