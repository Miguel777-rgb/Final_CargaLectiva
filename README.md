<div align="center">
  <h1>SISCargaLectiva</h1>
  <p><b>Planificación de la carga lectiva de la Universidad La Salle (Arequipa)</b></p>
  <p>
    <kbd>Google Apps Script</kbd>
    <kbd>Google Sheets</kbd>
    <kbd>HTML5</kbd>
    <kbd>JavaScript (V8)</kbd>
    <kbd>Alpine.js 3.17.5</kbd>
  </p>
</div>

<p>
Aplicación web en Google Apps Script que resuelve tres casos de uso: qué cursos y grupos abre cada carrera en un ciclo
(<b>CU-001 Registrar plan de ciclo</b>), qué docentes los dictan (<b>CU-002 Carga docente</b>) y con qué ciclos, carreras,
cuentas, docentes y límites de horas trabaja el sistema (<b>CU-003 Configurar el sistema</b>). Los datos viven en el Google Sheet
vinculado <q>SISCargaLectiva - Centro de datos</q>.
</p>

<p>
Todo está en Apps Script: 10 archivos y unas 5 200 líneas de aplicación (casi un tercio, comentarios), sin compilación,
dependencias ni servicios externos. El backend REST de Spring Boot que hubo en noviembre se borró en la entrega final
(<time datetime="2026-12">diciembre de 2026</time>). El estado anterior a la simplificación está en la etiqueta
<code>antes-de-simplificar</code>.
</p>

## Qué hace

<dl>
  <dt><b>Inicio</b></dt>
  <dd>Tres botones: <kbd>Registrar plan de ciclo</kbd>, <kbd>Carga docente</kbd> y <kbd>Configuración</kbd>. El CU del rol del usuario se resalta; el otro abre su vista en solo lectura.</dd>

  <dt><b>Acceso</b></dt>
  <dd>La cuenta tiene que ser de <code>@ulasalle.edu.pe</code> y figurar en la pestaña Usuarios como <code>coordinador</code> o <code>director</code>. Si no, se muestra <q>Acceso denegado</q> con el motivo.</dd>

  <dt><b>CU-001</b> · <abbr title="Edita el plan de sus carreras">Coordinador de carrera</abbr></dt>
  <dd>Elige el ciclo, ve la tabla de carreras y pulsa <kbd>Editar</kbd> en una de sus carreras. Pega el rango copiado de Excel o Google Sheets, o sube un <code>.csv</code> (con <code>;</code> o <code>,</code>), y el servidor lo interpreta: encuentra las cabeceras aunque haya títulos encima, toma la segunda <q>HT</q> como total y lee <code>1-2</code> como semestre 1, grupo 2. Las filas de otra carrera se descartan con aviso, y lo que no entiende lo conserva con un aviso en la fila. Después puede agregar o quitar grupos, hacer desdobles parciales y fusionar grupos de su carrera o de otras. Una fusión con otra carrera se guarda solo en el plan que la crea, y la otra carrera la ve como <q>FUS – fusionado con …</q>. El plan se guarda con un solo botón <kbd>Guardar</kbd>.</dd>

  <dt><b>CU-002</b> · <abbr title="Asigna docentes a las carreras de su departamento">Director de departamento</abbr></dt>
  <dd>La carga es <b>por carrera</b>: el Director edita las carreras de su departamento y ve las demás en solo lectura. Cada grupo tiene docente de teoría (T) y de práctica (P), o T1…Tn / P1…Pn si hay desdoble. Una fusión se asigna en la carrera de su grupo principal. Hay carga masiva con el formato CargaXDepartamento (pegado o <code>.csv</code>), búsqueda de docentes por nombre y reglas A07 a A15 al guardar: A07 (más de 40 h) impide guardar y A12 (cargo con más de 24 h) pide un motivo. Los límites de horas de las reglas son parámetros del CU-003.</dd>

  <dt><b>CU-003</b> · Director de departamento <small>(el Coordinador la ve en solo lectura)</small></dt>
  <dd>La vista <q>Configuración</q> tiene cinco pestañas:
    <ul>
      <li><b>Parámetros</b>: los límites de horas de A07–A15, que <code>CargaDocente.js</code> lee de la pestaña Parametros del Sheet.</li>
      <li><b>Ciclos</b>: agregar un ciclo nuevo, una instancia nueva de planificación que pasa a ser la que abren por defecto los dos CU.</li>
      <li><b>Carreras</b>: agregar y editar.</li>
      <li><b>Usuarios</b>: agregar, editar y quitar cuentas; decide quién entra y con qué rol.</li>
      <li><b>Docentes</b>: agregar y editar el catálogo que usan las reglas.</li>
    </ul>
    La sigla, el correo y el nombre del docente no se cambian, porque con ellos se guardan planes, cargas y asignaciones.</dd>

  <dt><b>En los CU-001 y CU-002</b></dt>
  <dd>Cada guardado crea una versión, y el historial permite verla y restaurarla como versión nueva. Al guardar se rechaza el cambio si hay una versión más nueva. El bloqueo de edición es por carrera, ciclo y CU, y vence tras 30 minutos sin actividad: mientras hay actividad, la vista lo renueva cada 5 minutos. No hay autoguardado.</dd>
</dl>

## Los 10 archivos

<p>Apps Script no admite un <code>.js</code> y un <code>.html</code> con el mismo nombre (<code>clasp push</code> falla), así que cada vista se llama <code>&lt;Nombre&gt;Vista.html</code> y su backend <code>&lt;Nombre&gt;.js</code>.</p>

<table>
  <thead>
    <tr><th>Archivo</th><th>Qué es</th><th align="right">Líneas</th></tr>
  </thead>
  <tbody>
    <tr><td><a href="AppScript/Index.js"><code>Index.js</code></a></td><td><code>doGet</code> (sirve la página), <code>include</code> (pega las vistas) e <code>indexUsuario</code> (dominio y pestaña Usuarios).</td><td align="right">102</td></tr>
    <tr><td><a href="AppScript/IndexVista.html"><code>IndexVista.html</code></a></td><td>Carcasa: Alpine desde el CDN, el CSS escrito a mano, la barra con las vistas, el correo y el rol, <q>Acceso denegado</q> y los <code>include</code> de las cuatro vistas.</td><td align="right">159</td></tr>
    <tr><td><a href="AppScript/InicioVista.html"><code>InicioVista.html</code></a></td><td>Inicio: los tres botones. No tiene backend.</td><td align="right">47</td></tr>
    <tr><td><a href="AppScript/PlanDeCicloVista.html"><code>PlanDeCicloVista.html</code></a></td><td>Vista del CU-001: marcado y <code>Alpine.data("planDeCiclo")</code>.</td><td align="right">821</td></tr>
    <tr><td><a href="AppScript/PlanDeCiclo.js"><code>PlanDeCiclo.js</code></a></td><td>Backend del CU-001: todo empieza por <code>plan</code>.</td><td align="right">967</td></tr>
    <tr><td><a href="AppScript/CargaDocenteVista.html"><code>CargaDocenteVista.html</code></a></td><td>Vista del CU-002: marcado y <code>Alpine.data("cargaDocente")</code>.</td><td align="right">754</td></tr>
    <tr><td><a href="AppScript/CargaDocente.js"><code>CargaDocente.js</code></a></td><td>Backend del CU-002: todo empieza por <code>carga</code>. Lee los límites de horas de la pestaña Parametros.</td><td align="right">1394</td></tr>
    <tr><td><a href="AppScript/ConfiguracionVista.html"><code>ConfiguracionVista.html</code></a></td><td>Vista del CU-003: marcado y <code>Alpine.data("configuracion")</code>.</td><td align="right">475</td></tr>
    <tr><td><a href="AppScript/Configuracion.js"><code>Configuracion.js</code></a></td><td>Backend del CU-003: todo empieza por <code>config</code>. Lee y escribe Parametros, Ciclos, Carreras, Usuarios y Docentes.</td><td align="right">517</td></tr>
    <tr><td><a href="AppScript/appsscript.json"><code>appsscript.json</code></a></td><td>Manifiesto: zona <code>America/Lima</code>, aplicación web del dominio y permisos de hojas de cálculo y correo (sin servicios externos).</td><td></td></tr>
  </tbody>
</table>

<p><code>AppScript/pruebas/</code> no se sube (<code>.claspignore</code>): <a href="AppScript/pruebas/logica.test.mjs"><code>logica.test.mjs</code></a> tiene las pruebas y <a href="AppScript/pruebas/recorrido.mjs"><code>recorrido.mjs</code></a>, el recorrido en Chrome y el Apps Script falso que usan las dos.</p>

## Cómo se empareja una vista con su backend

<table>
  <thead><tr><th>Vista (navegador)</th><th>Backend (Apps Script)</th><th>Prefijo</th></tr></thead>
  <tbody>
    <tr><td><code>IndexVista.html</code></td><td><code>Index.js</code></td><td><code>index</code></td></tr>
    <tr><td><code>PlanDeCicloVista.html</code></td><td><code>PlanDeCiclo.js</code></td><td><code>plan</code></td></tr>
    <tr><td><code>CargaDocenteVista.html</code></td><td><code>CargaDocente.js</code></td><td><code>carga</code></td></tr>
    <tr><td><code>ConfiguracionVista.html</code></td><td><code>Configuracion.js</code></td><td><code>config</code></td></tr>
  </tbody>
</table>

<ul>
  <li><b>Mismo verbo, con prefijo en el servidor:</b> el método <code>guardar()</code> del componente llama a <code>planGuardar()</code>, <code>buscarDocentes()</code> a <code>cargaBuscarDocentes()</code>, <code>agregarCiclo()</code> a <code>configAgregarCiclo()</code>, etc. Cada método escribe su propia llamada a <code>google.script.run</code> con promesa (sin envoltorio compartido), así que se ve en el mismo sitio qué función del servidor se llama y qué se hace con la respuesta.</li>
  <li><b>Nada compartido entre los CU.</b> En Apps Script todos los nombres son globales, así que todo lo del CU-001 empieza por <code>plan</code>, todo lo del CU-002 por <code>carga</code> y todo lo del CU-003 por <code>config</code>. Lo que el CU-003 configura llega a los otros por el Sheet (pestañas), nunca por código. Bloqueo, versionado, lectura de CSV y normalización están copiados en cada <code>.js</code>, y dentro de cada <code>.js</code> en cada función que los usa. Una prueba comprueba que ningún nombre de un CU aparece en el otro.</li>
  <li><b>Cabecera:</b> cada archivo empieza con un comentario que dice qué vista es, qué botón llama a qué método y a qué función del servidor, y qué pestañas del Sheet usa. En los <code>.js</code>, el cuadro <samp>QUÉ PESTAÑAS TOCA CADA FUNCIÓN</samp> dice qué <mark>lee</mark>, <mark>escribe</mark> o <mark>borra</mark> cada función pública y si toma el <mark>candado</mark>.</li>
  <li><b>Una función por acción, de arriba abajo.</b> Cada función pública del servidor hace toda su acción dentro de sí misma y se lee como un texto, con <samp>PASO 1</samp>, <samp>PASO 2</samp>…: validar el usuario, leer las pestañas, tomar el candado, escribir, responder. Lo que necesita (leer una pestaña, cortar con un error, pasar a texto) son herramientas de una línea declaradas al principio de esa misma función. En las vistas, los métodos van en el orden en que se usan y cada uno sigue el mismo patrón: <code>ocupado</code>, llamada, respuesta, <code>finally</code>.</li>
  <li><b>Respuesta del servidor:</b> toda función pública devuelve <code>{ ok: true, datos }</code> o <code>{ ok: false, error: "mensaje" }</code> y nunca lanza. Las escrituras van dentro de <code>LockService.getScriptLock()</code>: si otro guardado no lo suelta en 10 segundos, la respuesta es <q>La hoja está ocupada con otro guardado; vuelve a intentarlo en unos segundos</q>. Si falta una pestaña, el mensaje la nombra (<q>Falta la pestaña 'Planes' en la hoja</q>).</li>
</ul>

<p>Así se ve, en cada vista, una llamada al servidor (aquí, <kbd>Guardar</kbd> del CU-001):</p>

```js
async guardar() {
  this.ocupado = "guardar";            // el botón muestra "Guardando…" y todos se deshabilitan
  this.error = "";
  let d = null;
  try {
    const r = await new Promise((listo, mal) => google.script.run
      .withSuccessHandler(listo)
      .withFailureHandler(mal)
      ["planGuardar"](this.doc.ciclo, this.doc.carrera, JSON.parse(JSON.stringify(this.plan)), this.doc.version));
    if (!r || !r.ok) throw new Error((r && r.error) || "Respuesta vacía del servidor.");
    d = r.datos;                         // { version, fecha, avisos }
  } catch (e) { this.error = (e && e.message) || String(e); }
  finally { this.ocupado = ""; }         // vuelve siempre, con éxito o con error
}
```

<p><small>En las vistas reales los comentarios van con <code>/* … */</code>, nunca con <code>//</code> (ver <a href="#dónde-se-usa-alpinejs">Dos cuidados</a>).</small></p>

### Marcas en los comentarios

<p>Sirven para seguir los datos. En el código cada marca lleva un ícono delante; búscalas por su texto (con <samp>SHEET ·</samp> se ven todas las lecturas y escrituras del Sheet).</p>

<table>
  <thead><tr><th>Marca</th><th>Dónde</th><th>Qué indica</th></tr></thead>
  <tbody>
    <tr><td><samp>SHEET · LEE</samp></td><td>servidor</td><td>aquí se leen filas de una pestaña</td></tr>
    <tr><td><samp>SHEET · ESCRIBE</samp></td><td>servidor</td><td>aquí se agrega o se reescribe una fila</td></tr>
    <tr><td><samp>SHEET · BORRA</samp></td><td>servidor</td><td>aquí se borra una fila</td></tr>
    <tr><td><samp>CANDADO</samp></td><td>servidor</td><td>solo una escritura a la vez en todo el script (<code>LockService</code>)</td></tr>
    <tr><td><samp>→ SERVIDOR</samp></td><td>vistas</td><td>sale la llamada a <code>google.script.run</code>; termina con una línea <samp>Sheet:</samp> que dice qué pestañas lee, escribe o borra esa llamada y si usa el candado</td></tr>
    <tr><td><samp>VUELVE</samp></td><td>vistas</td><td>llega la respuesta <code>{ ok, datos }</code></td></tr>
    <tr><td><samp>SOLO MEMORIA</samp></td><td>vistas</td><td>el cambio vive en el navegador hasta pulsar <kbd>Guardar</kbd></td></tr>
    <tr><td><samp>VIENE DE</samp> / <samp>SIGUE EN</samp></td><td>los dos lados</td><td>de dónde llega una llamada y dónde continúa</td></tr>
    <tr><td><samp>ALPINE ·</samp></td><td>vistas</td><td>lo que pidió el docente con Alpine: navegación, botones en espera y <code>x-for</code> con datos del servidor</td></tr>
  </tbody>
</table>

<p>Una prueba compara el cuadro de pestañas y cada línea <samp>Sheet:</samp> con el código, así que no se quedan desactualizados.</p>

<details>
  <summary><b>Funciones públicas de cada archivo</b></summary>

<table>
  <thead><tr><th>Archivo</th><th>Funciones públicas</th></tr></thead>
  <tbody>
    <tr><td><code>Index.js</code></td><td><code>doGet</code>, <code>include</code>, <code>indexUsuario</code></td></tr>
    <tr><td><code>PlanDeCiclo.js</code></td><td><code>planInicio</code>, <code>planAbrir</code>, <code>planInterpretar</code>, <code>planCandidatosFusion</code>, <code>planGuardar</code>, <code>planMantener</code>, <code>planSalir</code>, <code>planHistorial</code>, <code>planVersion</code>, <code>planRestaurar</code></td></tr>
    <tr><td><code>CargaDocente.js</code></td><td><code>cargaInicio</code>, <code>cargaAbrir</code>, <code>cargaInterpretar</code>, <code>cargaBuscarDocentes</code>, <code>cargaGuardar</code>, <code>cargaMantener</code>, <code>cargaSalir</code>, <code>cargaHistorial</code>, <code>cargaVersion</code>, <code>cargaRestaurar</code></td></tr>
    <tr><td><code>Configuracion.js</code></td><td><code>configInicio</code>, <code>configGuardarParametro</code>, <code>configAgregarCiclo</code>, <code>configGuardarCarrera</code>, <code>configGuardarUsuario</code>, <code>configQuitarUsuario</code>, <code>configGuardarDocente</code></td></tr>
  </tbody>
</table>

</details>

## Dónde se usa Alpine.js

<p>Alpine 3.17.5 se carga desde el CDN en <a href="AppScript/IndexVista.html#L26"><code>IndexVista.html:26</code></a>:</p>

```html
<script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.17.5/dist/cdn.min.js"></script>
```

<p>Cada vista registra lo suyo dentro de <code>document.addEventListener("alpine:init", …)</code>. En el código, cada uno de estos usos lleva al lado un comentario con <samp>ALPINE ·</samp>.</p>

<table>
  <thead><tr><th>Uso</th><th>Dónde</th></tr></thead>
  <tbody>
    <tr>
      <td><b>Navegación.</b> <code>Alpine.store("nav", { vista: "inicio" })</code> y cada vista en <code>&lt;section x-show="$store.nav.vista === '…'"&gt;</code></td>
      <td>Store en <a href="AppScript/IndexVista.html#L119">IndexVista.html:119</a>; barra con <code>@click</code> y <code>:class</code> activo en <a href="AppScript/IndexVista.html#L84">IndexVista.html:84-87</a>; botones de Inicio en <a href="AppScript/InicioVista.html#L26">InicioVista.html:26</a>, <a href="AppScript/InicioVista.html#L34">:34</a> y <a href="AppScript/InicioVista.html#L42">:42</a>; secciones en <a href="AppScript/PlanDeCicloVista.html#L30">PlanDeCicloVista.html:30</a>, <a href="AppScript/CargaDocenteVista.html#L27">CargaDocenteVista.html:27</a> y <a href="AppScript/ConfiguracionVista.html#L24">ConfiguracionVista.html:24</a>. Al mostrarse, cada vista pide de nuevo sus datos si no tiene nada abierto.</td>
    </tr>
    <tr>
      <td><b>Usuario.</b> <code>Alpine.store("usuario")</code> con el correo, el rol y el motivo de <q>Acceso denegado</q></td>
      <td><a href="AppScript/IndexVista.html#L122">IndexVista.html:122</a></td>
    </tr>
    <tr>
      <td><b>Botones en espera.</b> <code>ocupado</code> vale la acción en curso (<code>"guardar"</code>, <code>"interpretar"</code>, <code>"buscar"</code>…) y vuelve a <code>""</code> en el éxito y en el error; los botones usan <code>:disabled="!!ocupado"</code> y <code>x-text="ocupado === 'guardar' ? 'Guardando…' : 'Guardar'"</code></td>
      <td>En cada método que llama al servidor; el patrón está explicado en <a href="AppScript/PlanDeCicloVista.html#L237">PlanDeCicloVista.html:237</a>, <a href="AppScript/CargaDocenteVista.html#L268">CargaDocenteVista.html:268</a> y <a href="AppScript/ConfiguracionVista.html#L196">ConfiguracionVista.html:196</a></td>
    </tr>
    <tr>
      <td><b><code>x-for</code> con datos del servidor (CU-001)</b></td>
      <td>Tabla de carreras (<code>planInicio</code>) <a href="AppScript/PlanDeCicloVista.html#L55">PlanDeCicloVista.html:55</a>; previsualización por semestre (<code>planInterpretar</code> / <code>planAbrir</code>) <a href="AppScript/PlanDeCicloVista.html#L141">:141</a>; historial (<code>planHistorial</code>) <a href="AppScript/PlanDeCicloVista.html#L100">:100</a>; candidatos de fusión (<code>planCandidatosFusion</code>) <a href="AppScript/PlanDeCicloVista.html#L206">:206</a></td>
    </tr>
    <tr>
      <td><b><code>x-for</code> con datos del servidor (CU-002)</b></td>
      <td>Resultados de la búsqueda (<code>cargaBuscarDocentes</code>) <a href="AppScript/CargaDocenteVista.html#L243">CargaDocenteVista.html:243</a>; tabla de secciones (<code>cargaAbrir</code>) <a href="AppScript/CargaDocenteVista.html#L189">:189</a>; advertencias (<code>cargaGuardar</code>) <a href="AppScript/CargaDocenteVista.html#L48">:48</a>; previsualización de la carga masiva (<code>cargaInterpretar</code>) <a href="AppScript/CargaDocenteVista.html#L159">:159</a></td>
    </tr>
    <tr>
      <td><b><code>x-for</code> con datos del servidor (CU-003)</b></td>
      <td>Parámetros (<code>configInicio</code> / <code>configGuardarParametro</code>) <a href="AppScript/ConfiguracionVista.html#L52">ConfiguracionVista.html:52</a>; ciclos (<code>configAgregarCiclo</code>) <a href="AppScript/ConfiguracionVista.html#L81">:81</a>; carreras (<code>configGuardarCarrera</code>) <a href="AppScript/ConfiguracionVista.html#L91">:91</a>; cuentas (<code>configGuardarUsuario</code> / <code>configQuitarUsuario</code>) <a href="AppScript/ConfiguracionVista.html#L106">:106</a>; docentes, filtrados en el navegador (<code>configGuardarDocente</code>) <a href="AppScript/ConfiguracionVista.html#L130">:130</a></td>
    </tr>
  </tbody>
</table>

<p>Por ejemplo, la tabla de parámetros del CU-003 se llena así con lo que devuelve el servidor:</p>

```html
<template x-for="p in parametros" :key="p.clave">
  <tr>
    <td x-text="p.clave"></td><td x-text="p.regla"></td><td x-text="p.descripcion"></td>
    <td><input type="number" min="1" max="80" x-model="valores[p.clave]" @keydown.enter="guardarParametro(p)"></td>
  </tr>
</template>
```

<p><b>Dos cuidados:</b></p>
<ul>
  <li><b><code>:disabled="!!ocupado"</code>, no <code>:disabled="ocupado"</code>.</b> Alpine solo quita un atributo booleano con <code>null</code>, <code>undefined</code> o <code>false</code>. Con el texto vacío <code>""</code> deja el botón deshabilitado. Una prueba revisa todos los <code>:disabled</code> de las vistas.</li>
  <li><b>Sin <code>//</code> en el JavaScript de las vistas.</b> HtmlService quita los comentarios de cada <code>&lt;script&gt;</code> y toma por comentario un <code>//</code> dentro de una cadena, lo que corta el código. Los comentarios van con <code>/* … */</code>, y una prueba lo comprueba.</li>
</ul>

## Datos

<p>El Google Sheet <a href="https://docs.google.com/spreadsheets/d/1p-0kW9efq--dgu2m-s6NecqfO7STgiWSG2_z8XqRrIM/edit">SISCargaLectiva - Centro de datos</a> está vinculado al script. Todas las celdas son texto, y la fila 1 lleva las cabeceras, inmovilizada.</p>

<table>
  <thead><tr><th>Pestaña</th><th>Columnas</th></tr></thead>
  <tbody>
    <tr><td>Usuarios</td><td><code>correo</code>, <code>rol</code> (coordinador / director), <code>carreras</code> (siglas separadas por coma), <code>departamento</code></td></tr>
    <tr><td>Ciclos</td><td><code>ciclo</code> (2026-1, 2026-2…)</td></tr>
    <tr><td>Carreras</td><td><code>sigla</code>, <code>nombre</code>, <code>departamento</code>: <kbd>DIMA</kbd> ING, IND, ARQ, ICO · <kbd>DACTE</kbd> ADM · <kbd>DACJ</kbd> DER · <kbd>DAHUC</kbd> COM, PSI</td></tr>
    <tr><td>Docentes</td><td><code>DOCENTE</code>, <code>DEPARTAMENTO</code>, <code>CONDICION</code>, <code>DEDICACION</code>, <code>CARGO</code>, <code>TC_OTRA_UNIV</code>, <code>NO_LECTIVAS</code></td></tr>
    <tr><td>Planes</td><td><code>ciclo</code>, <code>carrera</code>, <code>version</code>, <code>usuario</code>, <code>fecha</code>, <code>contenido</code> (JSON)</td></tr>
    <tr><td>Cargas</td><td><code>ciclo</code>, <code>carrera</code>, <code>version</code>, <code>usuario</code>, <code>fecha</code>, <code>motivo</code>, <code>contenido</code> (JSON)</td></tr>
    <tr><td>Bloqueos</td><td><code>cu</code> (plan / carga), <code>ciclo</code>, <code>carrera</code>, <code>correo</code>, <code>vence</code></td></tr>
    <tr><td>Parametros</td><td><code>clave</code>, <code>valor</code>, <code>descripcion</code>, <code>usuario</code>, <code>fecha</code>: los límites de horas de A07–A15 (CU-003). La crea el primer <kbd>Guardar</kbd> de un parámetro; un parámetro sin fila vale lo que escriben los CU (40, 16, 24, 8, 20, 24 y 40 h).</td></tr>
  </tbody>
</table>

<p>Cada guardado añade una fila con el contenido completo, y la versión vigente es la de número más alto. Las fechas están en hora de Perú (<time datetime="2026-11-04T02:29:49-05:00">2026-11-04T02:29:49-05:00</time>). El JSON de una versión tiene que caber en una celda de 50 000 caracteres; el plan más grande (Derecho) ocupa unos 12 000.</p>

<p>Antes de la simplificación se hizo una copia del libro en Drive: <q>SISCargaLectiva - Centro de datos (respaldo antes de simplificar 2026-11-03)</q>. Los Excel de ejemplo siguen en <code>docs/archivos/</code>, y los planes y las cargas se vuelven a ingresar desde la aplicación.</p>

## Pruebas

<p>Desde la raíz, con Node 24 y sin instalar nada:</p>

```bash
node --test AppScript/pruebas/logica.test.mjs
```

<p>Son <b>85 pruebas</b>: la carcasa, CU-001, CU-002, los comentarios (que el cuadro de pestañas de cada <code>.js</code> y la línea <samp>Sheet:</samp> de cada llamada al servidor digan lo mismo que el código) y CU-003 (permisos, validaciones, candado, que lo configurado lo usen los otros CU y la vista), con Apps Script simulado en <code>vm</code> y los <code>&lt;script&gt;</code> de las vistas ejecutados con un Alpine falso. Usan los Excel reales de <code>docs/archivos/</code>: las 8 carreras dan 345 asignaturas y 366 grupos. Psicología repite el código 9.2.5.24 en dos cursos, y el segundo se lee como otro grupo, con aviso. Con Node 24, <code>node --test AppScript/pruebas/</code> no funciona porque toma la carpeta como un archivo, así que hay que nombrar el archivo.</p>

```bash
node AppScript/pruebas/recorrido.mjs
```

<p>El recorrido local abre la página en Chrome sin ventana, con el Apps Script falso, y recorre (<b>36 comprobaciones</b>):</p>
<ol>
  <li><q>Acceso denegado</q> con una cuenta de fuera y con una sin rol.</li>
  <li><kbd>Inicio</kbd> &gt; <kbd>Registrar plan de ciclo</kbd>: pegar, fusionar con otra carrera, <kbd>Guardar</kbd> y ver el historial.</li>
  <li><kbd>Carga docente</kbd>: pegar, <kbd>Guardar</kbd> y buscar un docente.</li>
  <li><kbd>Configuración</kbd>: guardar un parámetro, agregar el ciclo 2027-1 y ver que <kbd>Carga docente</kbd> lo abre.</li>
</ol>
<p>En cada llamada comprueba que el botón muestra su estado de carga y luego vuelve, y al final que no hubo errores en la consola. En Windows encuentra Chrome solo; si no, usa la variable <code>CHROME</code>.</p>

```bash
node AppScript/pruebas/recorrido.mjs --dev https://script.google.com/a/macros/ulasalle.edu.pe/s/<ID-de-@HEAD>/dev
```

<p>Hace lo mismo contra <code>/dev</code>, en una ventana de Chrome con un perfil propio (<code>~/.sis-recorrido-chrome</code>). La primera vez hay que iniciar sesión en esa ventana con una cuenta <code>@ulasalle.edu.pe</code>. Recorre el CU que corresponde al rol de la cuenta, y <b>guarda en el Sheet real</b>. El tramo de Configuración solo corre en local, para no crear ciclos ni cambiar parámetros reales.</p>

```bash
node AppScript/pruebas/recorrido.mjs --servidor
```

<p>Solo sirve la vista previa local en <code>http://127.0.0.1:8765/?usuario=&lt;correo&gt;</code>.</p>

## Despliegue

<ol>
  <li>Inicia sesión en clasp con tu propia cuenta, que necesita acceso de edición al proyecto y al Sheet: <code>clasp login</code>. No compartas <code>~/.clasprc.json</code>.</li>
  <li>Activa la Apps Script API en <a href="https://script.google.com/home/usersettings">script.google.com/home/usersettings</a>.</li>
  <li>Sube los cambios desde <code>AppScript/</code>: <code>clasp push --force</code>.</li>
  <li>Prueba en <code>/dev</code>. La URL sale de la implementación <code>@HEAD</code> de <code>clasp list-deployments</code>.</li>
  <li>Para actualizar la URL pública <code>/exec</code> (solo cuando lo pida el equipo): <code>clasp deploy -i AKfycbw7tEwKcnD54HU4To7xEiKA0FHBecpk3e_MAgdoFc81_55fWWG-NcsfmPSAq0BpkKZB -d "&lt;descripción&gt;"</code>.</li>
  <li>Para que el docente vea el código, comparte con su cuenta el Google Sheet <q>SISCargaLectiva - Centro de datos</q>: el proyecto de Apps Script está ligado a él y se abre desde <kbd>Extensiones</kbd> &gt; <kbd>Apps Script</kbd>.</li>
</ol>

## Documentación

<ul>
  <li><a href="docs/mapa-interactivo.html"><code>docs/mapa-interactivo.html</code></a>: mapa interactivo para abrir en el navegador. Cubre la carcasa, CU-001 y CU-002 (todavía no la vista Configuración). Eliges un botón de la app y lees, de arriba abajo, lo que pasa en la pantalla, en el servidor y en el Google Sheet, con el código real y un recorrido animado paso a paso. También trae las 7 pestañas del Sheet con qué funciones las leen, escriben o borran, una simulación de versiones y bloqueos con dos coordinadores, 71 preguntas en lenguaje sencillo con enlaces al paso exacto del código (también por qué en el editor de Apps Script los <code>.js</code> se ven como <code>.gs</code>) y cómo se publica un cambio. Los pasos y las marcas salen de los comentarios del código: si cambias <code>AppScript/</code>, ejecuta <code>python3 docs/actualizar-mapa.py</code>.</li>
  <li><a href="docs/CU/"><code>docs/CU/</code></a>: CU-001, CU-002 y CU-003 en Word.</li>
  <li><a href="docs/requerimientos/requirements.md"><code>docs/requerimientos/requirements.md</code></a>: requisitos, decisiones del equipo y lo que quedó fuera de alcance.</li>
  <li><a href="docs/QA/Checklist.md"><code>docs/QA/Checklist.md</code></a>: criterios que debe cumplir cada caso de uso.</li>
  <li><a href="docs/feedback/"><code>docs/feedback/</code></a>: transcripción de la clase y revisiones del docente.</li>
</ul>
