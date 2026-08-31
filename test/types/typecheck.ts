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

const stringResult: Promise<string> = exclusive.canonicalise("<doc/>");
void stringResult;

const document = new DOMParser().parseFromString("<doc/>", "application/xml");
const domResult: Promise<string> = inclusive.canonicalise(document.documentElement);
void domResult;
