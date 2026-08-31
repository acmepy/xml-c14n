import createCanonicalisationFactory, {
  CANONICALISATION,
  CANONICALISATION_WITH_COMMENTS,
  Canonicalisation,
  EXCLUSIVE_CANONICALISATION,
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS,
  ExclusiveCanonicalisation
} from "xml-c14n";

const factory = createCanonicalisationFactory();
const constructedFactory = new createCanonicalisationFactory();
const exclusive = factory.createCanonicaliser(EXCLUSIVE_CANONICALISATION, {
  inclusiveNamespaces: ["ds", "#default"]
});
const exclusiveWithComments = constructedFactory.createCanonicaliser(
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS
);
const inclusive = factory.createCanonicaliser(CANONICALISATION, { includeComments: false });
const inclusiveWithComments = factory.createCanonicaliser(CANONICALISATION_WITH_COMMENTS);

exclusive.addInclusiveNamespace("soap").setIncludeComments(true);
exclusiveWithComments.getInclusiveNamespaces();
inclusive.setIncludeComments(false);
inclusiveWithComments.name();

factory.registerAlgorithm("urn:custom", () => new Canonicalisation());
factory.registerAlgorithm("urn:custom-exclusive", () => new ExclusiveCanonicalisation());

exclusive.canonicalise("<doc/>", (error, xml) => {
  if (error) throw error;
  const result: string | undefined = xml;
  void result;
});

const document = new DOMParser().parseFromString("<doc/>", "application/xml");
inclusive.canonicalise(document.documentElement, (error, xml) => {
  if (error) throw error;
  const result: string | undefined = xml;
  void result;
});
