# xml-c14n-esm

Implementación ESM de Exclusive XML Canonicalization 1.0 compatible con la API
de [`deoxxa/xml-c14n`](https://github.com/deoxxa/xml-c14n). Funciona sobre un
DOM Level 1 ya construido: el DOM nativo del navegador o un parser compatible
en Node.js.

Solo se distribuye ESM. CommonJS no está soportado.

## Instalación

```sh
npm install xml-c14n-esm
```

Se requiere Node.js 20 o posterior. El paquete de producción no incluye un
parser XML: en Node debe proporcionarse un DOM, por ejemplo mediante
`@xmldom/xmldom`.

## Uso en Node.js

```js
import { DOMParser } from "@xmldom/xmldom";
import createCanonicalisationFactory, {
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS
} from "xml-c14n-esm";

const document = new DOMParser().parseFromString(
  "<doc>Hello<!-- comment --></doc>",
  "application/xml"
);
const factory = createCanonicalisationFactory();
const canonicaliser = factory.createCanonicaliser(
  EXCLUSIVE_CANONICALISATION_WITH_COMMENTS
);

canonicaliser.canonicalise(document.documentElement, (error, xml) => {
  if (error) throw error;
  console.log(xml);
  // <doc>Hello<!-- comment --></doc>
});
```

## Uso en navegador

Importa el bundle ESM generado por Rollup y usa el `DOMParser` nativo:

```html
<script type="module">
  import createCanonicalisationFactory, {
    EXCLUSIVE_CANONICALISATION
  } from "./dist/xml-c14n.js";

  const document = new DOMParser().parseFromString(
    '<p:doc xmlns:p="urn:example"/>',
    "application/xml"
  );
  const canonicaliser = createCanonicalisationFactory()
    .createCanonicaliser(EXCLUSIVE_CANONICALISATION);

  canonicaliser.canonicalise(document.documentElement, (error, xml) => {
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

- `http://www.w3.org/2001/10/xml-exc-c14n#`
- `http://www.w3.org/2001/10/xml-exc-c14n#WithComments`

El algoritmo sin comentarios acepta `includeComments` e
`inclusiveNamespaces`. La variante `WithComments` fuerza la inclusión de
comentarios. Las instancias también mantienen los métodos compatibles
`name()`, `canonicalise(node, callback)`, `getIncludeComments()`,
`setIncludeComments()`, `getInclusiveNamespaces()`,
`setInclusiveNamespaces()` y `addInclusiveNamespace()`.

`canonicalise` siempre termina de forma asíncrona y llama al callback como
`(error, canonicalXml)`.

## Desarrollo

```sh
npm install
npm run build
npm test
```

`npm test` usa exclusivamente el runner nativo `node --test`. La suite valida
la API, los fixtures `small.xml`, `prefix-redefinition.xml` y `example.xml` de
la referencia, y el bundle ESM en Chromium a través de Playwright. Para preparar el navegador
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
import createCanonicalisationFactory from "xml-c14n-esm";

const c14n = createCanonicalisationFactory();
```

## Procedencia

La superficie de API es compatible con `deoxxa/xml-c14n`; esta es una
implementación ESM nueva. El algoritmo implementa la recomendación
[Exclusive XML Canonicalization 1.0](https://www.w3.org/TR/xml-exc-c14n/).
