/**
 * Converts the accepted canonicalisation input to a DOM node. Browsers use the
 * native parser; Node loads the bundled runtime dependency only when a string
 * is actually supplied.
 */
export async function normaliseDomInput(input) {
  if (typeof input !== "string") return input;

  if (typeof globalThis.DOMParser === "function") {
    const document = new globalThis.DOMParser().parseFromString(input, "application/xml");
    const parserError = document.getElementsByTagName("parsererror")[0];
    if (parserError) throw new Error(`Invalid XML: ${parserError.textContent}`);
    return document;
  }

  const moduleName = "@xmldom/xmldom";
  const { DOMParser } = await import(moduleName);
  const errors = [];
  let document;
  try {
    document = new DOMParser({
      onError(level, message) {
        if (level === "error" || level === "fatalError") errors.push(message);
      }
    }).parseFromString(input, "application/xml");
  } catch (error) {
    throw new Error(`Invalid XML: ${error.message}`);
  }
  if (errors.length > 0) throw new Error(`Invalid XML: ${errors.join("; ")}`);
  return document;
}
