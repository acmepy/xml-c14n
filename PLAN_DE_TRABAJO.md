# Plan de trabajo — reimplementación ESM de `xml-c14n`

## Objetivo

Crear una reimplementación moderna y compatible con la API pública de
[`deoxxa/xml-c14n`](https://github.com/deoxxa/xml-c14n), distribuida solo como
JavaScript ESM y utilizable tanto en Node.js como en navegadores. No se
proveerá una entrada CommonJS.

La secuencia de trabajo es obligatoria: **primero implementación**, **después
pruebas** y **por último README**.

## Estado inicial constatado

- El directorio de trabajo no contiene archivos ni pruebas existentes.
- El repositorio de referencia no publica una carpeta de tests, pero sí
  ejemplos XML que se usarán como fixtures de compatibilidad.
- La API que debe conservarse incluye una fábrica de canonicalizadores y los
  algoritmos Exclusive XML Canonicalization 1.0 con y sin comentarios.

Si antes o durante la implementación se agregan tests heredados al proyecto,
se conservarán, adaptarán solo lo imprescindible para ESM y se ejecutarán como
parte de la validación. No se sustituirán por tests nuevos.

## Compatibilidad funcional requerida

| Superficie | Comportamiento compatible |
| --- | --- |
| Exportación principal | Fábrica invocable con o sin `new`, equivalente a `CanonicalisationFactory`. |
| `registerAlgorithm(uri, implementation)` | Registra/reemplaza una factoría de algoritmo y devuelve la propia fábrica. |
| `getAlgorithm(uri)` | Devuelve la factoría registrada para el URI. |
| `createCanonicaliser(uri, options)` | Construye el canonicalizador registrado, propagando `options`. |
| `algorithm.name()` | Devuelve el URI del algoritmo. |
| `algorithm.canonicalise(node, cb)` | Canonicaliza un nodo DOM y entrega `(error, resultado)` mediante callback. |
| Algoritmos incluidos | `http://www.w3.org/2001/10/xml-exc-c14n#` y `http://www.w3.org/2001/10/xml-exc-c14n#WithComments`. |
| Opciones | `includeComments` e `inclusiveNamespaces`; la variante `WithComments` fuerza comentarios. |

La entrada aceptará un DOM Level 1 ya construido. En navegador funcionará con
el DOM nativo; en Node se elegirá un parser DOM ESM compatible como dependencia
de desarrollo/prueba o como peer/documentación, sin introducir APIs exclusivas
de Node en el núcleo.

## Tareas

### Fase 0 — Preparación y contrato

- [x] Crear `package.json` con `"type": "module"`, campo `exports` ESM,
  scripts de prueba basados en el runner nativo `node --test` y scripts de
  construcción con Rollup.
- [ ] Configurar Rollup para generar `dist/` desde la entrada ESM: un bundle
  ESM para navegador y, si se requiere una entrada separada para Node, mantener
  también esa salida en formato ESM. No generar artefactos CommonJS.
- [x] Definir la versión mínima de Node compatible (20) y los navegadores
  objetivo (navegadores modernos con ESM y DOM Level 1).
- [x] Fijar el contrato de errores para URI no registrado, DOM inválido y
  opciones inválidas, sin alterar los casos válidos de la API original.
- [x] Registrar las fuentes normativas: Exclusive XML Canonicalization 1.0 y
  los ejemplos/fixtures de la referencia (`small.xml`,
  `prefix-redefinition.xml` y `example.xml`), junto con el flujo de
  `example.js`.

### Fase 1 — Implementación (sin escribir tests nuevos)

- [x] Implementar la entrada ESM y `CanonicalisationFactory`, incluyendo el
  registro aislado por instancia y los dos URI integrados.
- [x] Implementar la abstracción/base `Algorithm` y la interfaz compatible
  `name()` / `canonicalise(node, callback)`.
  - [x] recorrido de documento, elemento, texto, CDATA, PI y comentarios;
  - [x] escape canónico de texto y atributos;
  - [x] orden lexicográfico canónico de atributos y declaraciones de espacio
    de nombres;
  - [x] cálculo de namespaces visiblemente utilizados y
    `inclusiveNamespaces`;
  - [x] manejo correcto de redefinición de prefijos y namespace por defecto;
  - [x] inclusión/exclusión de comentarios según algoritmo/opciones.
- [x] Mantener el núcleo portable: no usar `fs`, `Buffer`, `process` ni APIs
  de Node dentro de los módulos de producción.
- [x] Añadir un adaptador o exportación explícita si es necesaria para consumir
  el mismo módulo desde bundlers sin transformar CommonJS.
- [x] Ejecutar Rollup y comprobar que el bundle de `dist/` no contiene APIs
  exclusivas de Node ni depende de una transformación CommonJS.
- [x] Ejecutar una comprobación manual mínima en Node y en un navegador con
  DOM real para detectar dependencias accidentales del entorno.

**Criterio de salida:** el código ESM puede importar la fábrica, crear ambos
canonicalizadores y canonicalizar un DOM en Node y browser. Hasta este punto no
se añaden tests nuevos ni se redacta el README.

### Fase 2 — Pruebas (solo tras cerrar la Fase 1)

- [x] Incorporar primero los tests existentes que se encuentren en el proyecto
  y hacerlos ejecutables en ESM; conservar sus fixtures y expectativas.
- [x] Incorporar los ejemplos XML de la referencia como tests de regresión:
  copiar los fixtures sin modificar su contenido, parsearlos y comparar la
  salida canónica con resultados esperados versionados. `small.xml` cubre el
  caso básico y comentarios; `prefix-redefinition.xml`, la redefinición de
  namespaces; y `example.xml` junto con `example.js`, el flujo de integración
  publicado con el algoritmo `WithComments`.
- [x] Usar exclusivamente `node:test` / `node --test` como runner. La
  comprobación de navegador, si necesita automatización, se iniciará desde un
  test de Node para conservar una única forma de ejecución.
- [x] Añadir tests de regresión para toda la superficie de API compatible:
  fábrica invocable/con `new`, registro, consulta, creación y opciones.
- [x] Añadir vectores de canonicalización para atributos, escapes, comentarios,
  instrucciones de procesamiento, CDATA, namespaces por defecto, prefijos
  redefinidos e `inclusiveNamespaces`.
- [x] Validar contra los vectores de prueba oficiales aplicables de Exclusive
  XML Canonicalization 1.0, manteniendo cada entrada y salida como fixtures.
- [x] Ejecutar `node --test` y la comprobación de navegador integrada en esa
  suite, corrigiendo únicamente defectos evidenciados por las pruebas.

**Criterio de salida:** todos los tests heredados encontrados y los nuevos
vectores pasan en ambos destinos; se documentan las divergencias inevitables de
DOM si aparecieran.

### Fase 3 — README (solo tras pasar la Fase 2)

- [x] Escribir el README ESM: instalación, importación en Node y navegador,
  requisito de un DOM preconstruido y ejemplo mínimo.
- [x] Documentar compatibilidad de API, ambos URI, opciones y uso basado en
  callback.
- [x] Incluir cómo ejecutar las pruebas en ambos entornos y las versiones
  soportadas.
- [x] Señalar de forma explícita que CommonJS no está soportado y, si procede,
  cómo migrar desde `require("xml-c14n")()`.
- [x] Documentar la procedencia de la compatibilidad y las atribuciones que
  correspondan a la referencia y a vectores de la especificación.

## Entregables

- Código fuente ESM portable para Node y browser.
- Configuración de paquete y scripts reproducibles.
- Configuración de Rollup y bundles ESM reproducibles en `dist/`.
- Suite de tests, incluyendo todos los tests heredados disponibles y fixtures
  de interoperabilidad.
- README terminado después de que la suite pase.

## Verificación final

- [x] Instalación limpia y ejecución de los scripts de test.
- [x] Construcción limpia de `dist/` mediante Rollup.
- [x] Importación ESM válida en Node.
- [x] Ejemplo funcional con un `DOMParser` nativo en navegador.
- [x] Revisión de que no se publicó entrada CommonJS ni dependencia de Node en
  el código de ejecución para browser.
- [x] Revisión de compatibilidad de nombres, URI, opciones, callbacks y valores
  de retorno con el proyecto de referencia.

## Ampliación — Canonical XML 1.0 inclusivo

Esta ampliación añade compatibilidad con la recomendación W3C Canonical XML
1.0 (15 de marzo de 2001), además de Exclusive XML Canonicalization ya
implementado. Su orden es obligatorio: **implementación**, **pruebas** y
**README**.

### Fase 4 — Implementación de C14N 1.0 (sin modificar tests ni README)

- [x] Implementar un canonicalizador inclusivo independiente del algoritmo
  exclusivo, reutilizando solo las utilidades de escape y la interfaz común.
- [x] Registrar los URI `http://www.w3.org/TR/2001/REC-xml-c14n-20010315` y
  `http://www.w3.org/TR/2001/REC-xml-c14n-20010315#WithComments` en la fábrica.
- [x] Incluir namespaces heredados requeridos por Canonical XML, ordenarlos por
  nombre local y eliminar únicamente declaraciones superfluas según C14N 1.0.
- [x] Mantener atributos `xml:*` presentes en el DOM y conservar las reglas de
  serialización de documento, texto, CDATA, PI, comentarios y `xmlns=""`.
- [x] Preservar portabilidad ESM para Node y navegador, sin dependencias de
  ejecución exclusivas de Node.

**Criterio de salida:** los dos URI inclusivos pueden crearse desde la API
existente y el algoritmo funciona sobre DOM Level 1 en Node y navegador.

**Estado:** completado; verificado en Node y Chromium.

### Fase 5 — Pruebas de C14N 1.0 (solo tras completar Fase 4)

- [x] Añadir pruebas `node:test` para registro, URI y variante con comentarios.
- [x] Añadir fixtures y vectores para namespaces heredados, `xml:lang`,
  `xml:space`, orden de atributos, declaraciones por defecto, PI/comentarios
  fuera del documento y CDATA.
- [x] Ejecutar vectores relevantes de la sección de ejemplos de Canonical XML
  1.0 y el bundle Rollup en Chromium desde la misma suite `node:test`.

**Criterio de salida:** la suite de Node y navegador pasa sin regresiones en
Exclusive C14N.

**Estado:** completado; `node --test` pasa 13 pruebas.

### Fase 6 — README de C14N 1.0 (solo tras completar Fase 5)

- [x] Documentar los URI inclusivos, su diferencia frente a Exclusive C14N y
  ejemplos de uso en Node y navegador.
- [x] Actualizar la matriz de compatibilidad y las instrucciones de pruebas.

## Ampliación — Entrada XML como string

La API conservará el soporte para nodos DOM y aceptará además XML como string
en `canonicalise(input, callback)`. El consumidor no tendrá que instalar
`@xmldom/xmldom`: será una dependencia de ejecución interna en Node, mientras
que el navegador usará su `DOMParser` nativo. El orden es obligatorio:
**implementación**, **pruebas** y **README**.

### Fase 7 — Implementación (sin modificar tests ni README)

- [x] Añadir un adaptador ESM de parsing que detecte `DOMParser` nativo en
  navegador y cargue `@xmldom/xmldom` internamente en Node.
- [x] Ampliar ambos canonicalizadores para aceptar un string XML sin modificar
  la semántica ni la compatibilidad de la entrada DOM existente.
- [x] Convertir errores de parsing XML en el primer argumento del callback y
  mantener la terminación asíncrona.
- [x] Declarar el parser como dependencia de producción sin incluirlo en el
  bundle de navegador de Rollup.

**Criterio de salida:** `canonicalise("<doc/>", callback)` funciona en Node y
navegador; `canonicalise(document.documentElement, callback)` continúa igual.

### Fase 8 — Pruebas (solo tras completar Fase 7)

- [x] Añadir casos `node:test` para string válido, DOM existente y XML inválido.
- [x] Ejecutar el mismo flujo de string contra el bundle ESM en Chromium.
- [x] Ejecutar la suite completa sin regresiones.

### Fase 9 — README (solo tras completar Fase 8)

- [x] Documentar la entrada string, la resolución de parser por entorno y que
  el consumidor de Node no debe instalar `@xmldom/xmldom` directamente.

## Ampliación — Tipos TypeScript

El paquete publicará declaraciones TypeScript para su API ESM, sin introducir
TypeScript como dependencia de ejecución. El orden es obligatorio:
**tipos/configuración**, **validación** y **README**.

### Fase 10 — Declaraciones (sin modificar tests ni README)

- [x] Añadir un archivo `.d.ts` exportado por el paquete para fábrica,
  canonicalizadores, opciones, callback y entrada XML string/DOM.
- [x] Declarar los cuatro URI integrados y las clases exportadas.
- [x] Configurar `package.json` para que TypeScript encuentre las declaraciones.

### Fase 11 — Validación (solo tras completar Fase 10)

- [x] Añadir una comprobación `tsc --noEmit` que cubra importación ESM, string,
  DOM, callbacks, opciones y algoritmos personalizados.
- [x] Ejecutar la suite JavaScript sin regresiones.

### Fase 12 — README (solo tras completar Fase 11)

- [x] Documentar disponibilidad de tipos TypeScript y un ejemplo de uso.

## Ampliación — Entradas Promise y callback

Se publicarán dos entradas ESM: la principal y `xml-c14n/promise` usarán
Promises; `xml-c14n/callback` conservará la API callback para migraciones.
El orden es obligatorio: **implementación**, **pruebas** y **README**.

### Fase 13 — Implementación (sin modificar tests ni README)

- [x] Migrar el núcleo de canonicalización a `Promise<string>`.
- [x] Publicar la entrada Promise como predeterminada y mediante `/promise`.
- [x] Crear la entrada `/callback` como adaptador de compatibilidad sobre el
  núcleo Promise, incluyendo la fábrica y los algoritmos integrados.
- [x] Configurar Rollup, `exports` y declaraciones `.d.ts` para ambas entradas.

### Fase 14 — Pruebas (solo tras completar Fase 13)

- [x] Ejecutar todos los casos existentes mediante la entrada Promise.
- [x] Añadir regresiones para la entrada callback y para ambos bundles ESM en
  Chromium.
- [x] Validar tipos TypeScript de Promise y callback.

### Fase 15 — README (solo tras completar Fase 14)

- [x] Documentar las dos entradas, priorizando Promise y mostrando la ruta de
  migración de callback a `await`.

## Corrección — empaquetado SEA/esbuild de `@xmldom/xmldom`

La entrada de Node debe mantener una importación estática de `@xmldom/xmldom`
para que esbuild pueda incluirla en un Single Executable Application (SEA). El
bundle de navegador seguirá usando `DOMParser` nativo y no incluirá esa
dependencia. El orden es: **implementación**, **pruebas** y **README**.

### Fase 16 — Implementación (sin modificar tests ni README)

- [x] Reemplazar la importación dinámica con una importación ESM estática en la
  ruta de Node.
- [x] Separar los bundles Node y browser de Rollup mediante un adaptador de
  parsing específico para navegador.
- [x] Publicar condiciones `node` y `browser` en `exports`, para Promise y
  callback, sin que los bundles browser resuelvan `@xmldom/xmldom`.

### Fase 17 — Pruebas (solo tras completar Fase 16)

- [x] Verificar que los bundles Node contienen una importación estática
  detectable por esbuild y que los browser no la contienen.
- [x] Ejecutar las pruebas Node, Chromium y TypeScript sin regresiones.

### Fase 18 — README (solo tras completar Fase 17)

- [x] Documentar el comportamiento de parsing por entorno y la compatibilidad
  con empaquetadores SEA/esbuild.
