/** Browser-only XML parser adapter; it deliberately has no Node dependencies. */
export async function normaliseDomInput(input) {
  if (typeof input !== "string") return input;
  if (typeof globalThis.DOMParser !== "function") {
    throw new Error("A native DOMParser is required to canonicalise an XML string in this environment");
  }
  const document = new globalThis.DOMParser().parseFromString(input, "application/xml");
  const parserError = document.getElementsByTagName("parsererror")[0];
  if (parserError) throw new Error(`Invalid XML: ${parserError.textContent}`);
  return document;
}
