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

- [ ] Crear `package.json` con `"type": "module"`, campo `exports` ESM,
  scripts de prueba basados en el runner nativo `node --test` y scripts de
  construcción con Rollup.
- [ ] Configurar Rollup para generar `dist/` desde la entrada ESM: un bundle
  ESM para navegador y, si se requiere una entrada separada para Node, mantener
  también esa salida en formato ESM. No generar artefactos CommonJS.
- [ ] Definir la versión mínima de Node compatible y los navegadores objetivo.
- [ ] Fijar el contrato de errores para URI no registrado, DOM inválido y
  opciones inválidas, sin alterar los casos válidos de la API original.
- [ ] Registrar las fuentes normativas: Exclusive XML Canonicalization 1.0 y
  los ejemplos/fixtures de la referencia (`small.xml`,
  `prefix-redefinition.xml` y `example.xml`).

### Fase 1 — Implementación (sin escribir tests nuevos)

- [ ] Implementar la entrada ESM y `CanonicalisationFactory`, incluyendo el
  registro aislado por instancia y los dos URI integrados.
- [ ] Implementar la abstracción/base `Algorithm` y la interfaz compatible
  `name()` / `canonicalise(node, callback)`.
- [ ] Implementar Exclusive XML Canonicalization:
  - [ ] recorrido de documento, elemento, texto, CDATA, PI y comentarios;
  - [ ] escape canónico de texto y atributos;
  - [ ] orden lexicográfico canónico de atributos y declaraciones de espacio
    de nombres;
  - [ ] cálculo de namespaces visiblemente utilizados y
    `inclusiveNamespaces`;
  - [ ] manejo correcto de redefinición de prefijos y namespace por defecto;
  - [ ] inclusión/exclusión de comentarios según algoritmo/opciones.
- [ ] Mantener el núcleo portable: no usar `fs`, `Buffer`, `process` ni APIs
  de Node dentro de los módulos de producción.
- [ ] Añadir un adaptador o exportación explícita si es necesaria para consumir
  el mismo módulo desde bundlers sin transformar CommonJS.
- [ ] Ejecutar Rollup y comprobar que el bundle de `dist/` no contiene APIs
  exclusivas de Node ni depende de una transformación CommonJS.
- [ ] Ejecutar una comprobación manual mínima en Node y en un navegador con
  DOM real para detectar dependencias accidentales del entorno.

**Criterio de salida:** el código ESM puede importar la fábrica, crear ambos
canonicalizadores y canonicalizar un DOM en Node y browser. Hasta este punto no
se añaden tests nuevos ni se redacta el README.

### Fase 2 — Pruebas (solo tras cerrar la Fase 1)

- [ ] Incorporar primero los tests existentes que se encuentren en el proyecto
  y hacerlos ejecutables en ESM; conservar sus fixtures y expectativas.
- [ ] Incorporar los ejemplos XML de la referencia como tests de regresión:
  copiar los fixtures sin modificar su contenido, parsearlos y comparar la
  salida canónica con resultados esperados versionados. `small.xml` cubrirá el
  caso básico y comentarios; `prefix-redefinition.xml`, la redefinición de
  namespaces; y `example.xml`, el escenario de uso publicado.
- [ ] Usar exclusivamente `node:test` / `node --test` como runner. La
  comprobación de navegador, si necesita automatización, se iniciará desde un
  test de Node para conservar una única forma de ejecución.
- [ ] Añadir tests de regresión para toda la superficie de API compatible:
  fábrica invocable/con `new`, registro, consulta, creación y opciones.
- [ ] Añadir vectores de canonicalización para atributos, escapes, comentarios,
  instrucciones de procesamiento, CDATA, namespaces por defecto, prefijos
  redefinidos e `inclusiveNamespaces`.
- [ ] Validar contra los vectores de prueba oficiales aplicables de Exclusive
  XML Canonicalization 1.0, manteniendo cada entrada y salida como fixtures.
- [ ] Ejecutar `node --test` y la comprobación de navegador integrada en esa
  suite, corrigiendo únicamente defectos evidenciados por las pruebas.

**Criterio de salida:** todos los tests heredados encontrados y los nuevos
vectores pasan en ambos destinos; se documentan las divergencias inevitables de
DOM si aparecieran.

### Fase 3 — README (solo tras pasar la Fase 2)

- [ ] Escribir el README ESM: instalación, importación en Node y navegador,
  requisito de un DOM preconstruido y ejemplo mínimo.
- [ ] Documentar compatibilidad de API, ambos URI, opciones y uso basado en
  callback.
- [ ] Incluir cómo ejecutar las pruebas en ambos entornos y las versiones
  soportadas.
- [ ] Señalar de forma explícita que CommonJS no está soportado y, si procede,
  cómo migrar desde `require("xml-c14n")()`.
- [ ] Añadir licencia, procedencia de la compatibilidad y atribuciones que
  correspondan a la referencia y a vectores de la especificación.

## Entregables

- Código fuente ESM portable para Node y browser.
- Configuración de paquete y scripts reproducibles.
- Configuración de Rollup y bundles ESM reproducibles en `dist/`.
- Suite de tests, incluyendo todos los tests heredados disponibles y fixtures
  de interoperabilidad.
- README terminado después de que la suite pase.

## Verificación final

- [ ] Instalación limpia y ejecución de los scripts de test.
- [ ] Construcción limpia de `dist/` mediante Rollup.
- [ ] Importación ESM válida en Node.
- [ ] Ejemplo funcional con un `DOMParser` nativo en navegador.
- [ ] Revisión de que no se publicó entrada CommonJS ni dependencia de Node en
  el código de ejecución para browser.
- [ ] Revisión de compatibilidad de nombres, URI, opciones, callbacks y valores
  de retorno con el proyecto de referencia.
