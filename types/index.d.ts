/// <reference lib="dom" />

/** A string of XML or a DOM node supplied by the caller. */
export type CanonicalisationInput = string | Node;

/** Callback invoked asynchronously with canonical XML or an error. */
export type CanonicalisationCallback = (error: Error | null, canonicalXml?: string) => void;

export interface CanonicalisationOptions {
  includeComments?: boolean;
}

export interface ExclusiveCanonicalisationOptions extends CanonicalisationOptions {
  inclusiveNamespaces?: string[];
}

export interface Canonicaliser {
  name(): string;
  canonicalise(input: CanonicalisationInput, callback: CanonicalisationCallback): void;
  getIncludeComments(): boolean;
  setIncludeComments(includeComments: boolean): this;
}

export interface ExclusiveCanonicaliser extends Canonicaliser {
  getInclusiveNamespaces(): string[];
  setInclusiveNamespaces(inclusiveNamespaces: string[]): this;
  addInclusiveNamespace(inclusiveNamespace: string): this;
}

export type CanonicalisationAlgorithmFactory = (options?: unknown) => Canonicaliser;

export interface CanonicalisationFactory {
  registerAlgorithm(uri: string, implementation: CanonicalisationAlgorithmFactory): this;
  getAlgorithm(uri: string): CanonicalisationAlgorithmFactory | undefined;
  createCanonicaliser(uri: typeof EXCLUSIVE_CANONICALISATION, options?: ExclusiveCanonicalisationOptions): ExclusiveCanonicaliser;
  createCanonicaliser(uri: typeof EXCLUSIVE_CANONICALISATION_WITH_COMMENTS, options?: Omit<ExclusiveCanonicalisationOptions, "includeComments">): ExclusiveCanonicaliser;
  createCanonicaliser(uri: typeof CANONICALISATION, options?: CanonicalisationOptions): Canonicaliser;
  createCanonicaliser(uri: typeof CANONICALISATION_WITH_COMMENTS, options?: Omit<CanonicalisationOptions, "includeComments">): Canonicaliser;
  createCanonicaliser(uri: string, options?: unknown): Canonicaliser;
}

export interface CanonicalisationFactoryConstructor {
  (): CanonicalisationFactory;
  new (): CanonicalisationFactory;
}

export const EXCLUSIVE_CANONICALISATION: "http://www.w3.org/2001/10/xml-exc-c14n#";
export const EXCLUSIVE_CANONICALISATION_WITH_COMMENTS: "http://www.w3.org/2001/10/xml-exc-c14n#WithComments";
export const CANONICALISATION: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";
export const CANONICALISATION_WITH_COMMENTS: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315#WithComments";

export class Canonicalisation implements Canonicaliser {
  constructor(options?: CanonicalisationOptions);
  name(): string;
  canonicalise(input: CanonicalisationInput, callback: CanonicalisationCallback): void;
  getIncludeComments(): boolean;
  setIncludeComments(includeComments: boolean): this;
}

export class ExclusiveCanonicalisation implements ExclusiveCanonicaliser {
  constructor(options?: ExclusiveCanonicalisationOptions);
  name(): string;
  canonicalise(input: CanonicalisationInput, callback: CanonicalisationCallback): void;
  getIncludeComments(): boolean;
  setIncludeComments(includeComments: boolean): this;
  getInclusiveNamespaces(): string[];
  setInclusiveNamespaces(inclusiveNamespaces: string[]): this;
  addInclusiveNamespace(inclusiveNamespace: string): this;
}

declare const CanonicalisationFactory: CanonicalisationFactoryConstructor;
export default CanonicalisationFactory;
