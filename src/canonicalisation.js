import Algorithm, { queueTask } from "./algorithm.js";
import { normaliseDomInput } from "./dom-input.js";
import { escapeAttribute, escapeText } from "./escape.js";

const XMLNS_NAMESPACE = "http://www.w3.org/2000/xmlns/";
const XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";

/** Implements the inclusive W3C Canonical XML 1.0 algorithm. */
export default class Canonicalisation extends Algorithm {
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
