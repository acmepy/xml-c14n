/// <reference lib="dom" />
import type { CanonicalisationInput, CanonicalisationOptions, ExclusiveCanonicalisationOptions } from "./promise.js";
export * from "./promise.js";
export type CanonicalisationCallback = (error: Error | null, canonicalXml?: string) => void;
export interface CallbackCanonicaliser { name(): string; canonicalise(input: CanonicalisationInput, callback: CanonicalisationCallback): void; getIncludeComments(): boolean; setIncludeComments(includeComments: boolean): this; }
export interface CallbackExclusiveCanonicaliser extends CallbackCanonicaliser { getInclusiveNamespaces(): string[]; setInclusiveNamespaces(inclusiveNamespaces: string[]): this; addInclusiveNamespace(inclusiveNamespace: string): this; }
export type CallbackAlgorithmFactory = (options?: unknown) => CallbackCanonicaliser;
export interface CallbackCanonicalisationFactory {
  registerAlgorithm(uri: string, implementation: CallbackAlgorithmFactory): this;
  getAlgorithm(uri: string): CallbackAlgorithmFactory | undefined;
  createCanonicaliser(uri: string, options?: CanonicalisationOptions | ExclusiveCanonicalisationOptions | unknown): CallbackCanonicaliser;
}
export interface CallbackCanonicalisationFactoryConstructor { (): CallbackCanonicalisationFactory; new (): CallbackCanonicalisationFactory; }
declare const CallbackCanonicalisationFactory: CallbackCanonicalisationFactoryConstructor;
export default CallbackCanonicalisationFactory;
