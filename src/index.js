import ExclusiveCanonicalisation from "./exclusive-canonicalisation.js";
import Canonicalisation from "./canonicalisation.js";

export const EXCLUSIVE_CANONICALISATION = "http://www.w3.org/2001/10/xml-exc-c14n#";
export const EXCLUSIVE_CANONICALISATION_WITH_COMMENTS = `${EXCLUSIVE_CANONICALISATION}WithComments`;
export const CANONICALISATION = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";
export const CANONICALISATION_WITH_COMMENTS = `${CANONICALISATION}#WithComments`;

const builtInAlgorithms = Object.freeze({
  [EXCLUSIVE_CANONICALISATION]: (options) => new ExclusiveCanonicalisation(options),
  [EXCLUSIVE_CANONICALISATION_WITH_COMMENTS]: (options) => new ExclusiveCanonicalisation({
    ...(options || {}),
    includeComments: true
  }),
  [CANONICALISATION]: (options) => new Canonicalisation(options),
  [CANONICALISATION_WITH_COMMENTS]: (options) => new Canonicalisation({
    ...(options || {}),
    includeComments: true
  })
});

export default function CanonicalisationFactory() {
  if (!new.target) return new CanonicalisationFactory();
  this.algorithms = Object.create(builtInAlgorithms);
}

CanonicalisationFactory.prototype.registerAlgorithm = function registerAlgorithm(uri, implementation) {
  this.algorithms[uri] = implementation;
  return this;
};

CanonicalisationFactory.prototype.getAlgorithm = function getAlgorithm(uri) {
  return this.algorithms[uri];
};

CanonicalisationFactory.prototype.createCanonicaliser = function createCanonicaliser(uri, options) {
  const implementation = this.getAlgorithm(uri);
  if (typeof implementation !== "function") {
    throw new Error(`No canonicalisation algorithm is registered for ${uri}`);
  }
  return implementation(options);
};

export { Canonicalisation, ExclusiveCanonicalisation };
