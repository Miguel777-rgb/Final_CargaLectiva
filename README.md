# SISCargaLectiva

Aplicación web en Google Apps Script para planificar la **carga lectiva** de la Universidad La Salle (Arequipa): qué cursos y grupos abre cada carrera en un ciclo (**CU-001 Registrar plan de ciclo**), qué docentes los dictan (**CU-002 Carga docente**) y con qué ciclos, carreras, cuentas, docentes y límites de horas trabaja el sistema (**CU-003 Configurar el sistema**). Los datos viven en el Google Sheet vinculado "SISCargaLectiva - Centro de datos".

Todo está en Apps Script: 10 archivos y unas 5 200 líneas de aplicación (casi un tercio, comentarios), sin compilación, dependencias ni servicios externos. El backend REST de Spring Boot que hubo en noviembre se borró en la entrega final (diciembre de 2026). El estado anterior a la simplificación está en la etiqueta `antes-de-simplificar`.

## Qué hace

- **Inicio** con tres botones: "Registrar plan de ciclo", "Carga docente" y "Configuración". El CU del rol del usuario se resalta; el otro abre su vista en solo lectura.
- **Acceso:** la cuenta tiene que ser de `@ulasalle.edu.pe` y figurar en la pestaña Usuarios como `coordinador` o `director`. Si no, se muestra "Acceso denegado" con el motivo.
- **CU-001 (Coordinador de carrera).** Elige el ciclo, ve la tabla de carreras y pulsa "Editar" en una de sus carreras. Pega el rango copiado de Excel o Google Sheets, o sube un `.csv` (con `;` o `,`), y el servidor lo interpreta: encuentra las cabeceras aunque haya títulos encima, toma la segunda "HT" como total y lee `1-2` como semestre 1, grupo 2. Las filas de otra carrera se descartan con aviso, y lo que no entiende lo conserva con un aviso en la fila. Después puede agregar o quitar grupos, hacer desdobles parciales y fusionar grupos de su carrera o de otras. Una fusión con otra carrera se guarda solo en el plan que la crea, y la otra carrera la ve como "FUS – fusionado con …". El plan se guarda con un solo botón "Guardar".
- **CU-002 (Director de departamento).** La carga es **por carrera**: el Director edita las carreras de su departamento y ve las demás en solo lectura. Cada grupo tiene docente de teoría (T) y de práctica (P), o T1…Tn / P1…Pn si hay desdoble. Una fusión se asigna en la carrera de su grupo principal. Hay carga masiva con el formato CargaXDepartamento (pegado o `.csv`), búsqueda de docentes por nombre y reglas A07 a A15 al guardar: A07 (más de 40 h) impide guardar y A12 (cargo con más de 24 h) pide un motivo. Los límites de horas de las reglas son parámetros del CU-003.
- **CU-003 (Director de departamento; el Coordinador la ve en solo lectura).** La vista "Configuración" tiene cinco pestañas: **Parámetros** (los límites de horas de A07–A15, que `CargaDocente.js` lee de la pestaña Parametros del Sheet), **Ciclos** (agregar un ciclo nuevo: una instancia nueva de planificación, que pasa a ser la que abren por defecto los dos CU), **Carreras** (agregar y editar), **Usuarios** (agregar, editar y quitar cuentas: decide quién entra y con qué rol) y **Docentes** (agregar y editar el catálogo que usan las reglas). La sigla, el correo y el nombre del docente no se cambian, porque con ellos se guardan planes, cargas y asignaciones.
- **En los dos CU:** cada guardado crea una versión, y el historial permite verla y restaurarla como versión nueva. Al guardar se rechaza el cambio si hay una versión más nueva. El bloqueo de edición es por carrera, ciclo y CU, y vence tras 30 minutos sin actividad: mientras hay actividad, la vista lo renueva cada 5 minutos. No hay autoguardado.

## Los 10 archivos

Apps Script no admite un `.js` y un `.html` con el mismo nombre (`clasp push` falla), así que cada vista se llama `<Nombre>Vista.html` y su backend `<Nombre>.js`.

| Archivo | Qué es | Líneas |
|---|---|---:|
| [AppScript/Index.js](AppScript/Index.js) | `doGet` (sirve la página), `include` (pega las vistas) e `indexUsuario` (dominio y pestaña Usuarios). | 102 |
| [AppScript/IndexVista.html](AppScript/IndexVista.html) | Carcasa: Alpine desde el CDN, el CSS escrito a mano, la barra con las vistas, el correo y el rol, "Acceso denegado" y los `include` de las cuatro vistas. | 159 |
| [AppScript/InicioVista.html](AppScript/InicioVista.html) | Inicio: los tres botones. No tiene backend. | 47 |
| [AppScript/PlanDeCicloVista.html](AppScript/PlanDeCicloVista.html) | Vista del CU-001: marcado y `Alpine.data("planDeCiclo")`. | 821 |
| [AppScript/PlanDeCiclo.js](AppScript/PlanDeCiclo.js) | Backend del CU-001: todo empieza por `plan`. | 967 |
| [AppScript/CargaDocenteVista.html](AppScript/CargaDocenteVista.html) | Vista del CU-002: marcado y `Alpine.data("cargaDocente")`. | 754 |
| [AppScript/CargaDocente.js](AppScript/CargaDocente.js) | Backend del CU-002: todo empieza por `carga`. Lee los límites de horas de la pestaña Parametros. | 1394 |
| [AppScript/ConfiguracionVista.html](AppScript/ConfiguracionVista.html) | Vista del CU-003: marcado y `Alpine.data("configuracion")`. | 475 |
| [AppScript/Configuracion.js](AppScript/Configuracion.js) | Backend del CU-003: todo empieza por `config`. Lee y escribe Parametros, Ciclos, Carreras, Usuarios y Docentes. | 517 |
| [AppScript/appsscript.json](AppScript/appsscript.json) | Manifiesto: zona `America/Lima`, aplicación web del dominio y permisos de hojas de cálculo y correo (sin servicios externos). | |

`AppScript/pruebas/` no se sube (`.claspignore`): [logica.test.mjs](AppScript/pruebas/logica.test.mjs) tiene las pruebas y [recorrido.mjs](AppScript/pruebas/recorrido.mjs), el recorrido en Chrome y el Apps Script falso que usan las dos.

## Cómo se empareja una vista con su backend

- **Mismo nombre, sufijo `Vista`:** `PlanDeCicloVista.html` ↔ `PlanDeCiclo.js`, `CargaDocenteVista.html` ↔ `CargaDocente.js`, `ConfiguracionVista.html` ↔ `Configuracion.js`, `IndexVista.html` ↔ `Index.js`.
- **Mismo verbo, con prefijo en el servidor:** el método `guardar()` del componente llama a `planGuardar()`, `buscarDocentes()` a `cargaBuscarDocentes()`, `agregarCiclo()` a `configAgregarCiclo()`, etc. Cada método escribe su propia llamada a `google.script.run` con promesa (sin envoltorio compartido), así que se ve en el mismo sitio qué función del servidor se llama y qué se hace con la respuesta.
- **Nada compartido entre los CU.** En Apps Script todos los nombres son globales, así que todo lo del CU-001 empieza por `plan`, todo lo del CU-002 por `carga` y todo lo del CU-003 por `config`. Lo que el CU-003 configura llega a los otros por el Sheet (pestañas), nunca por código. Bloqueo, versionado, lectura de CSV y normalización están copiados en cada `.js`, y dentro de cada `.js` en cada función que los usa. Una prueba comprueba que ningún nombre de un CU aparece en el otro.
- **Cabecera:** cada archivo empieza con un comentario que dice qué vista es, qué botón llama a qué método y a qué función del servidor, y qué pestañas del Sheet usa. En los `.js`, el cuadro "QUÉ PESTAÑAS TOCA CADA FUNCIÓN" dice qué lee (📥), escribe (📤) o borra (🗑) cada función pública y si toma el candado (🔒).
- **Una función por acción, de arriba abajo.** Cada función pública del servidor hace toda su acción dentro de sí misma y se lee como un texto, con `PASO 1`, `PASO 2`…: validar el usuario, leer las pestañas, tomar el candado, escribir, responder. Lo que necesita (leer una pestaña, cortar con un error, pasar a texto) son herramientas de una línea declaradas al principio de esa misma función. En las vistas, los métodos van en el orden en que se usan y cada uno sigue el mismo patrón: `ocupado`, llamada, respuesta, `finally`.
- **Marcas en los comentarios** para seguir los datos: `📥 SHEET · LEE`, `📤 SHEET · ESCRIBE`, `🗑 SHEET · BORRA` y `🔒 CANDADO` en el servidor; `📡 → SERVIDOR`, `⬅ VUELVE` y `✎ SOLO MEMORIA` en las vistas; `⬅ VIENE DE` y `➡ SIGUE EN` en los dos lados para saber de dónde llega una llamada y dónde continúa. Con buscar `SHEET ·` se ven todas las lecturas y escrituras del Sheet. En las vistas, cada `📡 → SERVIDOR` termina con una línea `Sheet: 📥 … · 📤 … · 🗑 … · 🔒 candado` con lo que toca esa llamada, y `ALPINE ·` marca lo que pidió el docente con Alpine (navegación, botones en espera y `x-for` con datos del servidor). Una prueba compara el cuadro de pestañas y cada línea `Sheet:` con el código, así que no se quedan desactualizados.
- **Respuesta del servidor:** toda función pública devuelve `{ ok: true, datos }` o `{ ok: false, error: "mensaje" }` y nunca lanza. Las escrituras van dentro de `LockService.getScriptLock()`: si otro guardado no lo suelta en 10 segundos, la respuesta es "La hoja está ocupada con otro guardado; vuelve a intentarlo en unos segundos". Si falta una pestaña, el mensaje la nombra ("Falta la pestaña 'Planes' en la hoja").

| Archivo | Funciones públicas |
|---|---|
| `Index.js` | `doGet`, `include`, `indexUsuario` |
| `PlanDeCiclo.js` | `planInicio`, `planAbrir`, `planInterpretar`, `planCandidatosFusion`, `planGuardar`, `planMantener`, `planSalir`, `planHistorial`, `planVersion`, `planRestaurar` |
| `CargaDocente.js` | `cargaInicio`, `cargaAbrir`, `cargaInterpretar`, `cargaBuscarDocentes`, `cargaGuardar`, `cargaMantener`, `cargaSalir`, `cargaHistorial`, `cargaVersion`, `cargaRestaurar` |
| `Configuracion.js` | `configInicio`, `configGuardarParametro`, `configAgregarCiclo`, `configGuardarCarrera`, `configGuardarUsuario`, `configQuitarUsuario`, `configGuardarDocente` |

## Dónde se usa Alpine.js

Alpine 3.17.5 se carga desde el CDN en [IndexVista.html:26](AppScript/IndexVista.html:26). Cada vista registra lo suyo dentro de `document.addEventListener("alpine:init", …)`. En el código, cada uno de estos usos lleva al lado un comentario con `ALPINE ·`.

| Uso | Dónde |
|---|---|
| **Navegación.** `Alpine.store("nav", { vista: "inicio" })` y cada vista en `<section x-show="$store.nav.vista === '…'">` | Store en [IndexVista.html:119](AppScript/IndexVista.html:119); barra con `@click` y `:class` activo en [IndexVista.html:84-87](AppScript/IndexVista.html:84); botones de Inicio en [InicioVista.html:26](AppScript/InicioVista.html:26), [:34](AppScript/InicioVista.html:34) y [:42](AppScript/InicioVista.html:42); secciones en [PlanDeCicloVista.html:30](AppScript/PlanDeCicloVista.html:30), [CargaDocenteVista.html:27](AppScript/CargaDocenteVista.html:27) y [ConfiguracionVista.html:24](AppScript/ConfiguracionVista.html:24). Al mostrarse, cada vista pide de nuevo sus datos si no tiene nada abierto |
| **Usuario.** `Alpine.store("usuario")` con el correo, el rol y el motivo de "Acceso denegado" | [IndexVista.html:122](AppScript/IndexVista.html:122) |
| **Botones en espera.** `ocupado` vale la acción en curso (`"guardar"`, `"interpretar"`, `"buscar"`…) y vuelve a `""` en el éxito y en el error; los botones usan `:disabled="!!ocupado"` y `x-text="ocupado === 'guardar' ? 'Guardando…' : 'Guardar'"` | En cada método que llama al servidor; el patrón está explicado en [PlanDeCicloVista.html:237](AppScript/PlanDeCicloVista.html:237), [CargaDocenteVista.html:268](AppScript/CargaDocenteVista.html:268) y [ConfiguracionVista.html:196](AppScript/ConfiguracionVista.html:196) |
| **`x-for` con datos del servidor (CU-001)** | Tabla de carreras (`planInicio`) [PlanDeCicloVista.html:55](AppScript/PlanDeCicloVista.html:55); previsualización por semestre (`planInterpretar` / `planAbrir`) [:141](AppScript/PlanDeCicloVista.html:141); historial (`planHistorial`) [:100](AppScript/PlanDeCicloVista.html:100); candidatos de fusión (`planCandidatosFusion`) [:206](AppScript/PlanDeCicloVista.html:206) |
| **`x-for` con datos del servidor (CU-002)** | Resultados de la búsqueda (`cargaBuscarDocentes`) [CargaDocenteVista.html:243](AppScript/CargaDocenteVista.html:243); tabla de secciones (`cargaAbrir`) [:189](AppScript/CargaDocenteVista.html:189); advertencias (`cargaGuardar`) [:48](AppScript/CargaDocenteVista.html:48); previsualización de la carga masiva (`cargaInterpretar`) [:159](AppScript/CargaDocenteVista.html:159) |
| **`x-for` con datos del servidor (CU-003)** | Parámetros (`configInicio` / `configGuardarParametro`) [ConfiguracionVista.html:52](AppScript/ConfiguracionVista.html:52); ciclos (`configAgregarCiclo`) [:81](AppScript/ConfiguracionVista.html:81); carreras (`configGuardarCarrera`) [:91](AppScript/ConfiguracionVista.html:91); cuentas (`configGuardarUsuario` / `configQuitarUsuario`) [:106](AppScript/ConfiguracionVista.html:106); docentes, filtrados en el navegador (`configGuardarDocente`) [:130](AppScript/ConfiguracionVista.html:130) |

Dos cuidados:

- **`:disabled="!!ocupado"`, no `:disabled="ocupado"`.** Alpine solo quita un atributo booleano con `null`, `undefined` o `false`. Con el texto vacío `""` deja el botón deshabilitado. Una prueba revisa todos los `:disabled` de las vistas.
- **Sin `//` en el JavaScript de las vistas.** HtmlService quita los comentarios de cada `<script>` y toma por comentario un `//` dentro de una cadena, lo que corta el código. Los comentarios van con `/* … */`, y una prueba lo comprueba.

## Datos

El Google Sheet [SISCargaLectiva - Centro de datos](https://docs.google.com/spreadsheets/d/1p-0kW9efq--dgu2m-s6NecqfO7STgiWSG2_z8XqRrIM/edit) está vinculado al script. Todas las celdas son texto, y la fila 1 lleva las cabeceras, inmovilizada.

| Pestaña | Columnas |
|---|---|
| Usuarios | `correo`, `rol` (coordinador / director), `carreras` (siglas separadas por coma), `departamento` |
| Ciclos | `ciclo` (2026-1, 2026-2…) |
| Carreras | `sigla`, `nombre`, `departamento` (DIMA → ING, IND, ARQ, ICO; DACTE → ADM; DACJ → DER; DAHUC → COM, PSI) |
| Docentes | `DOCENTE`, `DEPARTAMENTO`, `CONDICION`, `DEDICACION`, `CARGO`, `TC_OTRA_UNIV`, `NO_LECTIVAS` |
| Planes | `ciclo`, `carrera`, `version`, `usuario`, `fecha`, `contenido` (JSON) |
| Cargas | `ciclo`, `carrera`, `version`, `usuario`, `fecha`, `motivo`, `contenido` (JSON) |
| Bloqueos | `cu` (plan / carga), `ciclo`, `carrera`, `correo`, `vence` |
| Parametros | `clave`, `valor`, `descripcion`, `usuario`, `fecha`: los límites de horas de A07–A15 (CU-003). La crea el primer "Guardar" de un parámetro; un parámetro sin fila vale lo que escriben los CU (40, 16, 24, 8, 20, 24 y 40 h). |

Cada guardado añade una fila con el contenido completo, y la versión vigente es la de número más alto. Las fechas están en hora de Perú ("2026-11-04T02:29:49-05:00"). El JSON de una versión tiene que caber en una celda de 50 000 caracteres; el plan más grande (Derecho) ocupa unos 12 000.

Antes de la simplificación se hizo una copia del libro en Drive: "SISCargaLectiva - Centro de datos (respaldo antes de simplificar 2026-11-03)". Los Excel de ejemplo siguen en `docs/archivos/`, y los planes y las cargas se vuelven a ingresar desde la aplicación.

## Pruebas

Desde la raíz, con Node 24 y sin instalar nada:

```bash
node --test AppScript/pruebas/logica.test.mjs
```

Son 85 pruebas: la carcasa, CU-001, CU-002, los comentarios (que el cuadro de pestañas de cada `.js` y la línea `Sheet:` de cada `📡` digan lo mismo que el código) y CU-003 (permisos, validaciones, candado, que lo configurado lo usen los otros CU y la vista), con Apps Script simulado en `vm` y los `<script>` de las vistas ejecutados con un Alpine falso. Usan los Excel reales de `docs/archivos/`: las 8 carreras dan 345 asignaturas y 366 grupos. Psicología repite el código 9.2.5.24 en dos cursos, y el segundo se lee como otro grupo, con aviso. Con Node 24, `node --test AppScript/pruebas/` no funciona porque toma la carpeta como un archivo, así que hay que nombrar el archivo.

```bash
node AppScript/pruebas/recorrido.mjs
```

El recorrido local abre la página en Chrome sin ventana, con el Apps Script falso, y recorre "Acceso denegado", Inicio → Registrar plan de ciclo → pegar, fusionar con otra carrera y guardar → historial, después Carga docente → pegar y guardar → buscar un docente, y por último Configuración → guardar un parámetro → agregar el ciclo 2027-1 → ver que Carga docente lo abre (36 comprobaciones). En cada llamada comprueba que el botón muestra su estado de carga y luego vuelve, y al final que no hubo errores en la consola. En Windows encuentra Chrome solo; si no, usa la variable `CHROME`.

```bash
node AppScript/pruebas/recorrido.mjs --dev https://script.google.com/a/macros/ulasalle.edu.pe/s/<ID-de-@HEAD>/dev
```

Hace lo mismo contra `/dev`, en una ventana de Chrome con un perfil propio (`~/.sis-recorrido-chrome`). La primera vez hay que iniciar sesión en esa ventana con una cuenta `@ulasalle.edu.pe`. Recorre el CU que corresponde al rol de la cuenta, y **guarda en el Sheet real**. El tramo de Configuración solo corre en local, para no crear ciclos ni cambiar parámetros reales.

```bash
node AppScript/pruebas/recorrido.mjs --servidor
```

Solo sirve la vista previa local en `http://127.0.0.1:8765/?usuario=<correo>`.

## Despliegue

1. Inicia sesión en clasp con tu propia cuenta, que necesita acceso de edición al proyecto y al Sheet: `clasp login`. No compartas `~/.clasprc.json`.
2. Activa la Apps Script API en https://script.google.com/home/usersettings.
3. Sube los cambios desde `AppScript/`: `clasp push --force`.
4. Prueba en `/dev`. La URL sale de la implementación `@HEAD` de `clasp list-deployments`.
5. Para actualizar la URL pública `/exec` (solo cuando lo pida el equipo): `clasp deploy -i AKfycbw7tEwKcnD54HU4To7xEiKA0FHBecpk3e_MAgdoFc81_55fWWG-NcsfmPSAq0BpkKZB -d "<descripción>"`.
6. Para que el docente vea el código, comparte con su cuenta el Google Sheet "SISCargaLectiva - Centro de datos": el proyecto de Apps Script está ligado a él y se abre desde Extensiones → Apps Script.

## Documentación

- [docs/mapa-interactivo.html](docs/mapa-interactivo.html): mapa interactivo para abrir en el navegador. Cubre la carcasa, CU-001 y CU-002 (todavía no la vista Configuración). Eliges un botón de la app y lees, de arriba abajo, lo que pasa en la pantalla, en el servidor y en el Google Sheet, con el código real y un recorrido animado paso a paso. También trae las 7 pestañas del Sheet con qué funciones las leen, escriben o borran, una simulación de versiones y bloqueos con dos coordinadores, 71 preguntas en lenguaje sencillo con enlaces al paso exacto del código (también por qué en el editor de Apps Script los `.js` se ven como `.gs`) y cómo se publica un cambio. Los pasos y las marcas salen de los comentarios del código: si cambias `AppScript/`, ejecuta `python3 docs/actualizar-mapa.py`.
- [instrucciones.md](instrucciones.md): qué se simplificó en noviembre, por qué y con qué decisiones (la entrega final, con la Configuración, está en la sección 10.2 de `requirements.md`).
- [docs/CU/](docs/CU/): CU-001, CU-002 y CU-003 en Word.
- [docs/requerimientos/requirements.md](docs/requerimientos/requirements.md): requisitos, decisiones del equipo y lo que quedó fuera de alcance.
- [docs/QA/Checklist.md](docs/QA/Checklist.md): criterios que debe cumplir cada caso de uso.
- [docs/feedback/](docs/feedback/): transcripción de la clase y revisiones del docente.
