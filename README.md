# xml-c14n

Implementación ESM de Canonical XML 1.0 y Exclusive XML Canonicalization 1.0,
compatible con la API de [`deoxxa/xml-c14n`](https://github.com/deoxxa/xml-c14n).
Acepta XML como string o un nodo DOM Level 1 ya construido.

Solo se distribuye ESM. CommonJS no está soportado.

## Instalación

```sh
npm install xml-c14n
```

Se requiere Node.js 20 o posterior. Al pasar un string en Node, el paquete
carga internamente `@xmldom/xmldom`; la aplicación consumidora no necesita
instalarlo. En navegador utiliza el `DOMParser` nativo.

## Uso en Node.js

```js
import createCanonicalisationFactory, {
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS
} from "xml-c14n";

const factory = createCanonicalisationFactory();
const canonicaliser = factory.createCanonicaliser(
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS
);

canonicaliser.canonicalise("<doc>Hello<!-- comment --></doc>", (error, xml) => {
  if (error) throw error;
  console.log(xml);
  // <doc>Hello<!-- comment --></doc>
});
```

## Uso en navegador

Importa el bundle ESM generado por Rollup. El string se analiza con el
`DOMParser` nativo:

```html
<script type="module">
  import createCanonicalisationFactory, {
    EXCLUSIVE_CANONICALISATION
  } from "./dist/xml-c14n.js";

  const canonicaliser = createCanonicalisationFactory()
    .createCanonicaliser(EXCLUSIVE_CANONICALISATION);

  canonicaliser.canonicalise('<p:doc xmlns:p="urn:example"/>', (error, xml) => {
    if (error) throw error;
    console.log(xml);
  });
</script>
```

## API compatible

La exportación por defecto es `CanonicalisationFactory`. Puede invocarse con o
sin `new`.

```js
const factory = createCanonicalisationFactory();
factory.registerAlgorithm(uri, (options) => new MyCanonicaliser(options));
factory.getAlgorithm(uri);
factory.createCanonicaliser(uri, options);
```

Los algoritmos integrados son:

- `http://www.w3.org/TR/2001/REC-xml-c14n-20010315`
- `http://www.w3.org/TR/2001/REC-xml-c14n-20010315#WithComments`
- `http://www.w3.org/2001/10/xml-exc-c14n#`
- `http://www.w3.org/2001/10/xml-exc-c14n#WithComments`

Los URI de Canonical XML 1.0 aplican canonicalización **inclusiva**: conservan
los namespaces heredados necesarios y los atributos `xml:*` de ancestros al
canonicalizar un elemento raíz. Los URI `xml-exc-c14n` aplican
canonicalización **exclusiva** y aceptan además `inclusiveNamespaces`.

Las variantes `WithComments` fuerzan la inclusión de comentarios. Las
instancias también mantienen los métodos compatibles
`name()`, `canonicalise(node, callback)`, `getIncludeComments()`,
`setIncludeComments()`, `getInclusiveNamespaces()`,
`setInclusiveNamespaces()` y `addInclusiveNamespace()`.

`canonicalise` siempre termina de forma asíncrona y llama al callback como
`(error, canonicalXml)`.

### TypeScript

El paquete incluye declaraciones TypeScript; no hace falta instalar
`@types/xml-c14n`. Están tipados la fábrica invocable/con `new`, los cuatro URI,
las opciones, callbacks y las entradas XML string o DOM.

```ts
import createCanonicalisationFactory, {
  EXCLUSIVE_CANONICALISATION,
  type CanonicalisationInput
} from "xml-c14n";

const input: CanonicalisationInput = "<doc/>";
const canonicaliser = createCanonicalisationFactory()
  .createCanonicaliser(EXCLUSIVE_CANONICALISATION);

canonicaliser.canonicalise(input, (error, xml) => {
  if (error) throw error;
  console.log(xml);
});
```

### Entrada XML string y DOM

La misma función admite ambas entradas:

```js
canonicaliser.canonicalise("<doc/>", callback);                 // string XML
canonicaliser.canonicalise(document.documentElement, callback); // DOM existente
```

En Node, el parser se carga solo al usar un string. Si ya dispones de un DOM,
no se carga ni se usa el parser interno. Los XML no válidos se reportan mediante
el primer argumento del callback.

### Canonical XML 1.0 inclusivo

```js
import createCanonicalisationFactory, {
  CANONICALISATION
} from "xml-c14n";

const canonicaliser = createCanonicalisationFactory()
  .createCanonicaliser(CANONICALISATION);
```

La entrada puede ser un string XML o un nodo DOM; no es una expresión XPath ni
un node-set. Cuando se necesita la expansión de entidades o atributos por
defecto del DTD, el DOM suministrado al canonicalizador debe exponerlos.

## Desarrollo

```sh
npm install
npm run build
npm test
npm run test:types
```

`npm test` usa exclusivamente el runner nativo `node --test`. La suite valida
la API, los fixtures `small.xml`, `prefix-redefinition.xml` y `example.xml` de
la referencia, los vectores de C14N 1.0 y el bundle ESM en Chromium a través
de Playwright. Para preparar el navegador
de esa prueba una vez por equipo:

```sh
npx playwright install chromium
```

## Migración desde CommonJS

En lugar de:

```js
const c14n = require("xml-c14n")();
```

use:

```js
import createCanonicalisationFactory from "xml-c14n";

const c14n = createCanonicalisationFactory();
```

## Procedencia

La superficie de API es compatible con `deoxxa/xml-c14n`; esta es una
implementación ESM nueva. Los algoritmos implementan las recomendaciones
[Canonical XML 1.0](https://www.w3.org/TR/2001/REC-xml-c14n-20010315) y
[Exclusive XML Canonicalization 1.0](https://www.w3.org/TR/xml-exc-c14n/).
