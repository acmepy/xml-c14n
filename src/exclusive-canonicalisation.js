import Algorithm, { queueTask } from "./algorithm.js";
import { normaliseDomInput } from "./dom-input.js";
import { escapeAttribute, escapeText } from "./escape.js";

const XMLNS_NAMESPACE = "http://www.w3.org/2000/xmlns/";
const XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";

/** Implements Exclusive XML Canonicalization 1.0. */
export default class ExclusiveCanonicalisation extends Algorithm {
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
        return childNodes(node)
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
      .sort(compareNamespaces)
      .map(({ prefix, uri }) => ` ${prefix ? `xmlns:${prefix}` : "xmlns"}="${escapeAttribute(uri)}"`)
      .join("");
    const attributes = attributesOf(element)
      .filter((attribute) => !isNamespaceAttribute(attribute))
      .sort(compareAttributes)
      .map((attribute) => ` ${attribute.name}="${escapeAttribute(attribute.value)}"`)
      .join("");
    const children = childNodes(element)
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

    for (const attribute of attributesOf(element)) {
      if (!isNamespaceAttribute(attribute) && attribute.prefix && attribute.prefix !== "xml") {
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

function childNodes(node) {
  return Array.from(node.childNodes || []);
}

function attributesOf(element) {
  return Array.from(element.attributes || []);
}

function isNamespaceAttribute(attribute) {
  return attribute.namespaceURI === XMLNS_NAMESPACE || attribute.name === "xmlns" || attribute.prefix === "xmlns";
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
  return prefix === "xml" ? XML_NAMESPACE : "";
}

function compareNamespaces(a, b) {
  return a.prefix.localeCompare(b.prefix);
}

function compareAttributes(a, b) {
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
