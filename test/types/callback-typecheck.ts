import createCallbackFactory, {
  EXCLUSIVE_CANONICALISATION,
  type CanonicalisationCallback
} from "xml-c14n/callback";

const factory = new createCallbackFactory();
const canonicaliser = factory.createCanonicaliser(EXCLUSIVE_CANONICALISATION);
const callback: CanonicalisationCallback = (error, xml) => {
  if (error) throw error;
  const result: string | undefined = xml;
  void result;
};
canonicaliser.canonicalise("<doc/>", callback);
