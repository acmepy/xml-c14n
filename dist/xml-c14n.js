/** Base class retained for API compatibility with xml-c14n. */
class Algorithm {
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

function queueTask(callback) {
  if (typeof queueMicrotask === "function") {
    queueMicrotask(callback);
    return;
  }
  Promise.resolve().then(callback);
}

/**
 * Converts the accepted canonicalisation input to a DOM node. Browsers use the
 * native parser; Node loads the bundled runtime dependency only when a string
 * is actually supplied.
 */
async function normaliseDomInput(input) {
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

function escapeText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\r/g, "&#xD;");
}

function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\"/g, "&quot;")
    .replace(/\t/g, "&#x9;")
    .replace(/\n/g, "&#xA;")
    .replace(/\r/g, "&#xD;");
}

const XMLNS_NAMESPACE$1 = "http://www.w3.org/2000/xmlns/";
const XML_NAMESPACE$1 = "http://www.w3.org/XML/1998/namespace";

/** Implements Exclusive XML Canonicalization 1.0. */
class ExclusiveCanonicalisation extends Algorithm {
  constructor(options = {}) {
    super(options);
    this.includeComments = Boolean(options.includeComments);
    this.inclusiveNamespaces = Array.isArray(options.inclusiveNamespaces)
      ? [...options.inclusiveNamespaces]
      : [];
  }

  name() {
    return "http://www.w3.org/2001/10/xml-exc-c14n#" +
      (this.includeComments ? "WithComments" : "");
  }

  canonicalise(node, callback) {
    if (typeof callback !== "function") {
      throw new TypeError("canonicalise requires a callback");
    }
    queueTask(async () => {
      try {
        callback(null, this._process(await normaliseDomInput(node), new Map()));
      } catch (error) {
        callback(error);
      }
    });
  }

  getIncludeComments() {
    return this.includeComments;
  }

  setIncludeComments(includeComments) {
    this.includeComments = Boolean(includeComments);
    return this;
  }

  getInclusiveNamespaces() {
    return [...this.inclusiveNamespaces];
  }

  setInclusiveNamespaces(inclusiveNamespaces) {
    if (!Array.isArray(inclusiveNamespaces)) {
      throw new TypeError("inclusiveNamespaces must be an array");
    }
    this.inclusiveNamespaces = [...inclusiveNamespaces];
    return this;
  }

  addInclusiveNamespace(inclusiveNamespace) {
    this.inclusiveNamespaces.push(inclusiveNamespace);
    return this;
  }

  _process(node, renderedNamespaces) {
    if (!node) {
      throw new TypeError("A DOM node is required");
    }
    switch (node.nodeType) {
      case 1:
        return this._renderElement(node, renderedNamespaces);
      case 3:
      case 4:
        return escapeText(node.data ?? node.nodeValue ?? "");
      case 7:
        return this._renderProcessingInstruction(node);
      case 8:
        return this.includeComments ? this._renderComment(node) : "";
      case 9:
      case 11:
        return childNodes$1(node)
          .map((child) => this._process(child, renderedNamespaces))
          .join("");
      case 10:
        return "";
      default:
        return "";
    }
  }

  _renderElement(element, renderedNamespaces) {
    const nextNamespaces = new Map(renderedNamespaces);
    const declarations = this._namespaceDeclarations(element, renderedNamespaces);
    for (const declaration of declarations) {
      nextNamespaces.set(declaration.prefix, declaration.uri);
    }

    const namespaces = declarations
      .sort(compareNamespaces$1)
      .map(({ prefix, uri }) => ` ${prefix ? `xmlns:${prefix}` : "xmlns"}="${escapeAttribute(uri)}"`)
      .join("");
    const attributes = attributesOf$1(element)
      .filter((attribute) => !isNamespaceAttribute$1(attribute))
      .sort(compareAttributes$1)
      .map((attribute) => ` ${attribute.name}="${escapeAttribute(attribute.value)}"`)
      .join("");
    const children = childNodes$1(element)
      .map((child) => this._process(child, nextNamespaces))
      .join("");
    return `<${element.tagName}${namespaces}${attributes}>${children}</${element.tagName}>`;
  }

  _namespaceDeclarations(element, renderedNamespaces) {
    const prefixes = new Set();
    const elementPrefix = element.prefix || "";
    // An unqualified descendant must explicitly reset a default namespace that
    // was rendered by an ancestor, even though its own namespaceURI is empty.
    if (element.namespaceURI || elementPrefix || (!elementPrefix && renderedNamespaces.has(""))) {
      prefixes.add(elementPrefix);
    }

    for (const attribute of attributesOf$1(element)) {
      if (!isNamespaceAttribute$1(attribute) && attribute.prefix && attribute.prefix !== "xml") {
        prefixes.add(attribute.prefix);
      }
    }
    for (const prefix of this.inclusiveNamespaces) {
      prefixes.add(prefix === "#default" ? "" : prefix);
    }

    const declarations = [];
    for (const prefix of prefixes) {
      if (prefix === "xml") continue;
      const uri = namespaceUri(element, prefix);
      const normalisedUri = uri || "";
      if (renderedNamespaces.get(prefix) !== normalisedUri) {
        declarations.push({ prefix, uri: normalisedUri });
      }
    }
    return declarations;
  }

  _renderComment(node) {
    return this._outsideDocumentPadding(node, `<!--${node.data ?? ""}-->`);
  }

  _renderProcessingInstruction(node) {
    const target = node.target || node.nodeName;
    if (String(target).toLowerCase() === "xml") return "";
    const data = node.data ?? node.nodeValue ?? "";
    const rendered = `<?${target}${data ? ` ${data}` : ""}?>`;
    return this._outsideDocumentPadding(node, rendered);
  }

  _outsideDocumentPadding(node, rendered) {
    const document = node.ownerDocument;
    if (!document || node.parentNode !== document || !document.documentElement) return rendered;
    const isBefore = isBeforeDocumentElement(node, document.documentElement);
    return isBefore ? `${rendered}\n` : `\n${rendered}`;
  }
}

function childNodes$1(node) {
  return Array.from(node.childNodes || []);
}

function attributesOf$1(element) {
  return Array.from(element.attributes || []);
}

function isNamespaceAttribute$1(attribute) {
  return attribute.namespaceURI === XMLNS_NAMESPACE$1 || attribute.name === "xmlns" || attribute.prefix === "xmlns";
}

function namespaceUri(element, prefix) {
  if (typeof element.lookupNamespaceURI === "function") {
    const found = element.lookupNamespaceURI(prefix || null);
    if (found !== null) return found;
  }
  for (let node = element; node && node.nodeType === 1; node = node.parentNode) {
    const name = prefix ? `xmlns:${prefix}` : "xmlns";
    const attribute = typeof node.getAttributeNode === "function" && node.getAttributeNode(name);
    if (attribute) return attribute.value;
  }
  return prefix === "xml" ? XML_NAMESPACE$1 : "";
}

function compareNamespaces$1(a, b) {
  return a.prefix.localeCompare(b.prefix);
}

function compareAttributes$1(a, b) {
  const namespaceA = a.namespaceURI || "";
  const namespaceB = b.namespaceURI || "";
  if (namespaceA !== namespaceB) return namespaceA < namespaceB ? -1 : 1;
  const nameA = a.localName || a.name;
  const nameB = b.localName || b.name;
  return nameA < nameB ? -1 : nameA > nameB ? 1 : 0;
}

function isBeforeDocumentElement(node, root) {
  for (let cursor = node.nextSibling; cursor; cursor = cursor.nextSibling) {
    if (cursor === root) return true;
  }
  return false;
}

const XMLNS_NAMESPACE = "http://www.w3.org/2000/xmlns/";
const XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";

/** Implements the inclusive W3C Canonical XML 1.0 algorithm. */
class Canonicalisation extends Algorithm {
  constructor(options = {}) {
    super(options);
    this.includeComments = Boolean(options.includeComments);
  }

  name() {
    return "http://www.w3.org/TR/2001/REC-xml-c14n-20010315" +
      (this.includeComments ? "#WithComments" : "");
  }

  canonicalise(node, callback) {
    if (typeof callback !== "function") {
      throw new TypeError("canonicalise requires a callback");
    }
    queueTask(async () => {
      try {
        callback(null, this._process(await normaliseDomInput(node), new Map(), true));
      } catch (error) {
        callback(error);
      }
    });
  }

  getIncludeComments() {
    return this.includeComments;
  }

  setIncludeComments(includeComments) {
    this.includeComments = Boolean(includeComments);
    return this;
  }

  _process(node, renderedNamespaces, isApex) {
    if (!node) throw new TypeError("A DOM node is required");
    switch (node.nodeType) {
      case 1:
        return this._renderElement(node, renderedNamespaces, isApex);
      case 3:
      case 4:
        return escapeText(node.data ?? node.nodeValue ?? "");
      case 7:
        return this._renderProcessingInstruction(node);
      case 8:
        return this.includeComments ? this._renderComment(node) : "";
      case 9:
      case 11:
        return childNodes(node)
          .map((child) => this._process(child, renderedNamespaces, false))
          .join("");
      case 10:
        return "";
      default:
        return "";
    }
  }

  _renderElement(element, renderedNamespaces, isApex) {
    const inScope = namespacesInScope(element);
    const declarations = [];
    for (const [prefix, uri] of inScope) {
      if (prefix === "xml") continue;
      ensureAbsoluteNamespaceUri(uri);
      if (renderedNamespaces.get(prefix) !== uri) {
        declarations.push({ prefix, uri });
      }
    }
    // A default namespace reset is represented as an absent namespace node in
    // XPath, but must be serialised when an output ancestor supplied a default.
    if (!inScope.has("") && renderedNamespaces.has("")) {
      declarations.push({ prefix: "", uri: "" });
    }

    const nextNamespaces = new Map(renderedNamespaces);
    for (const declaration of declarations) nextNamespaces.set(declaration.prefix, declaration.uri);

    const attributes = attributesOf(element).filter((attribute) => !isNamespaceAttribute(attribute));
    if (isApex) addInheritedXmlAttributes(element, attributes);
    attributes.sort(compareAttributes);

    const namespaces = declarations
      .sort(compareNamespaces)
      .map(({ prefix, uri }) => ` ${prefix ? `xmlns:${prefix}` : "xmlns"}="${escapeAttribute(uri)}"`)
      .join("");
    const renderedAttributes = attributes
      .map((attribute) => ` ${attribute.name}="${escapeAttribute(attribute.value)}"`)
      .join("");
    const children = childNodes(element)
      .map((child) => this._process(child, nextNamespaces, false))
      .join("");
    return `<${element.tagName}${namespaces}${renderedAttributes}>${children}</${element.tagName}>`;
  }

  _renderComment(node) {
    return this._outsideDocumentPadding(node, `<!--${node.data ?? ""}-->`);
  }

  _renderProcessingInstruction(node) {
    const target = node.target || node.nodeName;
    if (String(target).toLowerCase() === "xml") return "";
    const data = node.data ?? node.nodeValue ?? "";
    return this._outsideDocumentPadding(node, `<?${target}${data ? ` ${data}` : ""}?>`);
  }

  _outsideDocumentPadding(node, rendered) {
    const document = node.ownerDocument;
    if (!document || node.parentNode !== document || !document.documentElement) return rendered;
    for (let cursor = node.nextSibling; cursor; cursor = cursor.nextSibling) {
      if (cursor === document.documentElement) return `${rendered}\n`;
    }
    return `\n${rendered}`;
  }
}

function childNodes(node) {
  return Array.from(node.childNodes || []);
}

function attributesOf(element) {
  return Array.from(element.attributes || []);
}

function isNamespaceAttribute(attribute) {
  return attribute.namespaceURI === XMLNS_NAMESPACE || attribute.name === "xmlns" || attribute.prefix === "xmlns";
}

function namespacesInScope(element) {
  const ancestors = [];
  for (let node = element; node && node.nodeType === 1; node = node.parentNode) ancestors.unshift(node);
  const namespaces = new Map();
  for (const node of ancestors) {
    for (const attribute of attributesOf(node)) {
      if (!isNamespaceAttribute(attribute)) continue;
      const prefix = attribute.name === "xmlns" ? "" : attribute.localName || attribute.name.slice(6);
      namespaces.set(prefix, attribute.value);
    }
  }
  return namespaces;
}

function addInheritedXmlAttributes(element, attributes) {
  const present = new Set(attributes.filter((attribute) => attribute.prefix === "xml").map((attribute) => attribute.localName || attribute.name));
  for (let ancestor = element.parentNode; ancestor && ancestor.nodeType === 1; ancestor = ancestor.parentNode) {
    for (const attribute of attributesOf(ancestor)) {
      if (attribute.namespaceURI !== XML_NAMESPACE && attribute.prefix !== "xml") continue;
      const name = attribute.localName || attribute.name;
      if (!present.has(name)) {
        attributes.push(attribute);
        present.add(name);
      }
    }
  }
}

function ensureAbsoluteNamespaceUri(uri) {
  if (uri && !/^[A-Za-z][A-Za-z0-9+.-]*:/.test(uri)) {
    throw new Error(`Canonical XML 1.0 does not permit relative namespace URI: ${uri}`);
  }
}

function compareNamespaces(a, b) {
  return a.prefix < b.prefix ? -1 : a.prefix > b.prefix ? 1 : 0;
}

function compareAttributes(a, b) {
  const namespaceA = a.namespaceURI || "";
  const namespaceB = b.namespaceURI || "";
  if (namespaceA !== namespaceB) return namespaceA < namespaceB ? -1 : 1;
  const nameA = a.localName || a.name;
  const nameB = b.localName || b.name;
  return nameA < nameB ? -1 : nameA > nameB ? 1 : 0;
}

const EXCLUSIVE_CANONICALISATION = "http://www.w3.org/2001/10/xml-exc-c14n#";
const EXCLUSIVE_CANONICALISATION_WITH_COMMENTS = `${EXCLUSIVE_CANONICALISATION}WithComments`;
const CANONICALISATION = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";
const CANONICALISATION_WITH_COMMENTS = `${CANONICALISATION}#WithComments`;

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

function CanonicalisationFactory() {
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

export { CANONICALISATION, CANONICALISATION_WITH_COMMENTS, Canonicalisation, EXCLUSIVE_CANONICALISATION, EXCLUSIVE_CANONICALISATION_WITH_COMMENTS, ExclusiveCanonicalisation, CanonicalisationFactory as default };
//# sourceMappingURL=xml-c14n.js.map
