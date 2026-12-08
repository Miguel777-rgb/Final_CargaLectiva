/* =====================================================================
   Configuracion.js · servidor del CU-003 "Configurar el sistema" (ConfiguracionVista.html)
   ---------------------------------------------------------------------
   CÓMO LEER ESTE ARCHIVO
   • Hay UNA función por acción de la vista. Cada una se lee de arriba abajo, como un texto: PASO 1,
     PASO 2… Todo lo que hace está escrito dentro de ella, aunque se repita en otras funciones.
   • Al principio de cada función hay unas "herramientas" de una línea que solo usa esa función:
       fallo("mensaje")  corta la acción y el mensaje llega al navegador tal cual.
       leer("X")         📥 todas las filas de la pestaña X como texto, sin la fila de cabeceras.
       texto(v)          v como texto ("" si es null o undefined).
       comoTexto(v)      v listo para escribir: lo que empieza por = + - @ lleva apóstrofo (no es fórmula).
   • Marcas en los comentarios:
       📥 SHEET · LEE       aquí se traen datos del Google Sheet
       📤 SHEET · ESCRIBE   aquí se agrega o se reescribe una fila
       🗑 SHEET · BORRA     aquí se borra una fila
       🔒 CANDADO          solo una escritura a la vez en todo el script (LockService)
       ↩ RESPUESTA         lo que vuelve al navegador
       ⬅ VIENE DE / ➡ SIGUE EN   de dónde llega la llamada y dónde continúa la historia
   • Todas devuelven { ok: true, datos } o { ok: false, error } y nunca lanzan. Las que escriben exigen el
     rol director: el coordinador ve la configuración en solo lectura.
   • Lo que se guarda aquí lo usan los CU: los ciclos y las carreras aparecen en las tablas de CU-001 y CU-002,
     las cuentas de Usuarios deciden quién entra y con qué rol, y los parámetros y la pestaña Docentes los usan
     las reglas A07–A15 de la carga docente (CargaDocente.js los lee de la hoja, no de este archivo).

   QUÉ BOTÓN LLAMA A QUÉ FUNCIÓN   (botón → método de ConfiguracionVista.html → función de aquí)
     Abrir la vista "Configuración" ......... inicio()            → configInicio
     "Guardar" de un parámetro .............. guardarParametro(p) → configGuardarParametro
     "Agregar ciclo" ........................ agregarCiclo()      → configAgregarCiclo
     "Guardar" (nueva carrera / editar) ..... guardarCarrera()    → configGuardarCarrera
     "Guardar" (nueva cuenta / editar) ...... guardarUsuario()     → configGuardarUsuario
     "Quitar" de una cuenta ................. quitarUsuario(u)    → configQuitarUsuario
     "Guardar" (nuevo docente / editar) ..... guardarDocente()     → configGuardarDocente

   QUÉ PESTAÑAS TOCA CADA FUNCIÓN   (📥 lee · 📤 escribe · 🗑 borra · 🔒 candado)
     configInicio ............ 📥 Usuarios, Parametros, Ciclos, Carreras, Docentes
     configGuardarParametro .. 📥 Usuarios, Parametros · 📤 Parametros · 🔒 candado
     configAgregarCiclo ...... 📥 Usuarios, Ciclos · 📤 Ciclos · 🔒 candado
     configGuardarCarrera .... 📥 Usuarios, Carreras · 📤 Carreras · 🔒 candado
     configGuardarUsuario .... 📥 Usuarios, Carreras · 📤 Usuarios · 🔒 candado
     configQuitarUsuario ..... 📥 Usuarios · 🗑 Usuarios · 🔒 candado
     configGuardarDocente .... 📥 Usuarios, Docentes · 📤 Docentes · 🔒 candado
     Sale del código: una prueba de pruebas/logica.test.mjs avisa si este cuadro y el código no coinciden.

   PESTAÑAS DEL SHEET QUE USA (todas como texto; la fila 1 son cabeceras)
     Usuarios (correo, rol, carreras, departamento) · Ciclos (ciclo) · Carreras (sigla, nombre, departamento)
     Docentes (DOCENTE, DEPARTAMENTO, CONDICION, DEDICACION, CARGO, TC_OTRA_UNIV, NO_LECTIVAS)
     Parametros (clave, valor, descripcion, usuario, fecha): si no existe, la crea el primer "Guardar" de un
       parámetro. Un parámetro sin fila vale lo que dice CONFIG_PARAMETROS_ (el valor de los CU).
   No usa nada de los otros archivos: todo lo de aquí empieza por "config".
   ===================================================================== */

/** @typedef {{ok: boolean, datos?: *, error?: string}} ConfigRespuesta Lo que devuelve cada función pública. */

/** Dominio de las cuentas que pueden entrar. */
var CONFIG_DOMINIO_ = "@ulasalle.edu.pe";
/** Los parámetros que se pueden editar: clave, valor por defecto (el que escriben los CU), regla que lo usa y qué es. */
var CONFIG_PARAMETROS_ = [
  { clave: "HORAS_MAX_DOCENTE", defecto: 40, regla: "A07", descripcion: "Máximo de horas lectivas semanales de un docente en el ciclo; si lo supera, la carga no se guarda." },
  { clave: "HORAS_MAX_TC_OTRA_UNIV", defecto: 16, regla: "A08", descripcion: "Horas desde las que se advierte a un docente con tiempo completo en otra universidad." },
  { clave: "HORAS_MAX_ORDINARIO", defecto: 24, regla: "A09", descripcion: "Horas desde las que se advierte a un docente ordinario." },
  { clave: "HORAS_MIN_TP", defecto: 8, regla: "A10", descripcion: "Mínimo de horas de un docente a tiempo parcial que dicta cursos no internacionales." },
  { clave: "HORAS_AVISO_CARGO", defecto: 20, regla: "A12", descripcion: "Horas desde las que se advierte a un docente con cargo." },
  { clave: "HORAS_MAX_CARGO", defecto: 24, regla: "A12", descripcion: "Horas desde las que un docente con cargo exige un motivo para guardar la carga." },
  { clave: "HORAS_TC_TOTAL", defecto: 40, regla: "A15", descripcion: "Horas lectivas más no lectivas que debe cubrir un docente a tiempo completo." }
];

/* =====================================================================
   ACCIÓN · Abrir la vista "Configuración"
   ===================================================================== */

/**
 * Todo lo que muestra la vista: los parámetros (con su valor vigente o el de por defecto), los ciclos, las carreras,
 * las cuentas, los docentes y los departamentos conocidos (para las sugerencias). No escribe nada.
 * ⬅ VIENE DE: ConfiguracionVista.html → inicio().
 * ↩ RESPUESTA: { correo, puedeEditar, parametros, ciclos, carreras, usuarios, docentes, departamentos }.
 * @returns {ConfigRespuesta}
 */
function configInicio() {
  const fallo = mensaje => { throw Object.assign(new Error(mensaje), { configPrevisto: true }); };
  const leer = nombre => { const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); if (!h) fallo("Falta la pestaña \"" + nombre + "\" en la hoja."); return h.getDataRange().getDisplayValues().slice(1); };
  const texto = v => (v === null || v === undefined ? "" : String(v));
  try {
    /* PASO 1 · ¿Quién eres? Google da el correo; tiene que ser de la universidad. 📥 SHEET · LEE "Usuarios": tu rol.
       Ver la configuración basta con tener rol; editarla, solo el director. */
    const correo = texto(Session.getActiveUser().getEmail()).trim().toLowerCase();
    if (!correo) fallo("Acceso denegado: cuenta no identificada: Google no informó tu correo. Entra con tu cuenta " + CONFIG_DOMINIO_ + ".");
    if (correo.slice(-CONFIG_DOMINIO_.length) !== CONFIG_DOMINIO_) fallo("Acceso denegado: cuenta fuera del dominio: solo pueden entrar cuentas " + CONFIG_DOMINIO_ + ".");
    const filasUsuarios = leer("Usuarios");
    const filaUsuario = filasUsuarios.filter(x => texto(x[0]).trim().toLowerCase() === correo)[0], rol = filaUsuario ? texto(filaUsuario[1]).trim().toLowerCase() : "";
    if (rol !== "coordinador" && rol !== "director") fallo("Acceso denegado: cuenta sin rol: " + correo + " no figura como coordinador ni director en la pestaña Usuarios.");

    /* PASO 2 · 📥 SHEET · LEE "Parametros", si existe. Cada parámetro toma el valor de su fila; si no tiene fila (o el
       valor no es un número mayor que 0), vale el de por defecto y se marca porDefecto. */
    const hojaParam = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Parametros");
    const filasParam = hojaParam && hojaParam.getLastRow() > 1 ? hojaParam.getDataRange().getDisplayValues().slice(1) : [];
    const parametros = CONFIG_PARAMETROS_.map(p => {
      const f = filasParam.filter(x => texto(x[0]).trim() === p.clave)[0], n = f ? Number(texto(f[1]).trim()) : NaN;
      const vale = f && texto(f[1]).trim() !== "" && n > 0;
      return { clave: p.clave, regla: p.regla, descripcion: p.descripcion, defecto: p.defecto, valor: vale ? n : p.defecto,
        porDefecto: !vale, usuario: vale ? texto(f[3]).trim() : "", fecha: vale ? texto(f[4]).trim() : "" };
    });

    /* PASO 3 · 📥 SHEET · LEE "Ciclos", "Carreras" y "Docentes", y arma las listas (las cuentas ya se leyeron en el PASO 1). */
    const ciclos = leer("Ciclos").map(x => texto(x[0]).trim()).filter(String);
    const carreras = leer("Carreras").map(x => ({ sigla: texto(x[0]).trim().toUpperCase(), nombre: texto(x[1]).trim(), departamento: texto(x[2]).trim().toUpperCase() }))
      .filter(c => c.sigla);
    const usuarios = filasUsuarios.map(x => ({ correo: texto(x[0]).trim().toLowerCase(), rol: texto(x[1]).trim().toLowerCase(), carreras: texto(x[2]).trim(),
      departamento: texto(x[3]).trim().toUpperCase() })).filter(u => u.correo);
    const docentes = leer("Docentes").map(x => ({ docente: texto(x[0]).replace(/\s+/g, " ").trim(), departamento: texto(x[1]).trim().toUpperCase(),
      condicion: texto(x[2]).trim(), dedicacion: texto(x[3]).trim().toUpperCase(), cargo: texto(x[4]).trim(), tcOtra: texto(x[5]).trim(),
      noLectivas: texto(x[6]).trim() })).filter(d => d.docente);

    /* PASO 4 · Departamentos conocidos (de las carreras, las cuentas y los docentes), para sugerirlos en los formularios. */
    const departamentos = carreras.map(c => c.departamento).concat(usuarios.map(u => u.departamento), docentes.map(d => d.departamento))
      .filter((d, i, l) => /^[A-Z]{2,10}$/.test(d) && l.indexOf(d) === i).sort();

    /* PASO 5 · ↩ RESPUESTA. ➡ SIGUE EN ConfiguracionVista.html → inicio(): las tablas de cada pestaña (x-for). */
    return { ok: true, datos: { correo, puedeEditar: rol === "director", parametros, ciclos, carreras, usuarios, docentes, departamentos } };
  } catch (e) {
    if (e && e.configPrevisto) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Error interno: " + (e && e.message ? e.message : e) };
  }
}

/* =====================================================================
   ACCIÓN · Botón "Guardar" de un parámetro
   ===================================================================== */

/**
 * Cambia el valor de un parámetro de horas en la pestaña Parametros (la crea si no existe). Solo el director.
 * ⬅ VIENE DE: ConfiguracionVista.html → guardarParametro(p).
 * ↩ RESPUESTA: { parametros } (la lista completa, ya con el valor nuevo).
 * @param {string} clave Una de CONFIG_PARAMETROS_, por ejemplo "HORAS_MAX_DOCENTE".
 * @param {string|number} valor Entero de 1 a 80.
 * @returns {ConfigRespuesta}
 */
function configGuardarParametro(clave, valor) {
  const fallo = mensaje => { throw Object.assign(new Error(mensaje), { configPrevisto: true }); };
  const leer = nombre => { const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); if (!h) fallo("Falta la pestaña \"" + nombre + "\" en la hoja."); return h.getDataRange().getDisplayValues().slice(1); };
  const texto = v => (v === null || v === undefined ? "" : String(v));
  const comoTexto = v => { const s = texto(v); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  /* Fecha y hora de Perú en ISO 8601: "2026-12-08T11:01:11-05:00". */
  const fechaPeru = ms => new Date(ms - 5 * 3600000).toISOString().slice(0, 19) + "-05:00";
  try {
    /* PASO 1 · ¿Quién eres? (correo, dominio y tu fila de 📥 "Usuarios"). Para cambiar la configuración hay que ser director. */
    const correo = texto(Session.getActiveUser().getEmail()).trim().toLowerCase();
    if (!correo) fallo("Acceso denegado: cuenta no identificada: Google no informó tu correo. Entra con tu cuenta " + CONFIG_DOMINIO_ + ".");
    if (correo.slice(-CONFIG_DOMINIO_.length) !== CONFIG_DOMINIO_) fallo("Acceso denegado: cuenta fuera del dominio: solo pueden entrar cuentas " + CONFIG_DOMINIO_ + ".");
    const filaUsuario = leer("Usuarios").filter(x => texto(x[0]).trim().toLowerCase() === correo)[0], rol = filaUsuario ? texto(filaUsuario[1]).trim().toLowerCase() : "";
    if (rol !== "coordinador" && rol !== "director") fallo("Acceso denegado: cuenta sin rol: " + correo + " no figura como coordinador ni director en la pestaña Usuarios.");
    if (rol !== "director") fallo("Solo el director de departamento puede cambiar la configuración.");

    /* PASO 2 · ¿Qué parámetro y qué valor? Un entero de 1 a 80 (horas semanales). */
    clave = texto(clave).trim().toUpperCase();
    const p = CONFIG_PARAMETROS_.filter(x => x.clave === clave)[0] || fallo("No existe el parámetro " + clave + ".");
    const t = texto(valor).trim(), n = /^\d+$/.test(t) ? Number(t) : NaN;
    if (!(n >= 1 && n <= 80)) fallo(clave + " debe ser un número entero de 1 a 80.");

    /* PASO 3 · 🔒 CANDADO: desde aquí hasta escribir, nadie más escribe en el Sheet (espera hasta 10 segundos). */
    const candado = LockService.getScriptLock();
    try { candado.waitLock(10000); } catch (e) { fallo("La hoja está ocupada con otro guardado; vuelve a intentarlo en unos segundos."); }
    try {
      /* 3a · 📤 SHEET · ESCRIBE: si la pestaña "Parametros" no existe, se crea con su fila de cabeceras. */
      const hojaParam = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Parametros") || SpreadsheetApp.getActiveSpreadsheet().insertSheet("Parametros");
      if (!hojaParam.getLastRow()) { hojaParam.appendRow(["clave", "valor", "descripcion", "usuario", "fecha"]); hojaParam.setFrozenRows(1); }

      /* 3b · 📥 SHEET · LEE "Parametros": el valor vigente de cada parámetro (sin fila = el de por defecto). El aviso de
         A12 no puede pasar al máximo de A12: con aviso 25 y máximo 24, el aviso nunca se vería. */
      const filas = hojaParam.getDataRange().getDisplayValues().slice(1);
      const vigente = k => { const f = filas.filter(x => texto(x[0]).trim() === k)[0], v = f ? Number(texto(f[1]).trim()) : NaN; return v > 0 ? v : CONFIG_PARAMETROS_.filter(x => x.clave === k)[0].defecto; };
      if (clave === "HORAS_AVISO_CARGO" && n > vigente("HORAS_MAX_CARGO")) fallo("HORAS_AVISO_CARGO no puede ser mayor que HORAS_MAX_CARGO (" + vigente("HORAS_MAX_CARGO") + ").");
      if (clave === "HORAS_MAX_CARGO" && n < vigente("HORAS_AVISO_CARGO")) fallo("HORAS_MAX_CARGO no puede ser menor que HORAS_AVISO_CARGO (" + vigente("HORAS_AVISO_CARGO") + ").");

      /* 3c · 📤 SHEET · ESCRIBE la fila del parámetro [clave, valor, descripción, tu correo, fecha de Perú]: reescribe la que
         tenía o agrega una al final. La fila queda con formato de texto (@). */
      const celdas = [clave, n, p.descripcion, correo, fechaPeru(Date.now())].map(comoTexto);
      const i = filas.findIndex(x => texto(x[0]).trim() === clave);
      let fila = i >= 0 ? i + 2 : 0;
      if (!fila) { hojaParam.appendRow(celdas); fila = hojaParam.getLastRow(); }
      hojaParam.getRange(fila, 1, 1, celdas.length).setNumberFormat("@").setValues([celdas]);

      /* PASO 4 · ↩ RESPUESTA con la lista completa (la vista reemplaza su tabla). ➡ SIGUE EN guardarParametro(p). */
      const despues = hojaParam.getDataRange().getDisplayValues().slice(1);
      const parametros = CONFIG_PARAMETROS_.map(x => {
        const f = despues.filter(y => texto(y[0]).trim() === x.clave)[0], v = f ? Number(texto(f[1]).trim()) : NaN, vale = f && v > 0;
        return { clave: x.clave, regla: x.regla, descripcion: x.descripcion, defecto: x.defecto, valor: vale ? v : x.defecto,
          porDefecto: !vale, usuario: vale ? texto(f[3]).trim() : "", fecha: vale ? texto(f[4]).trim() : "" };
      });
      return { ok: true, datos: { parametros } };
    } finally { candado.releaseLock(); }
  } catch (e) {
    if (e && e.configPrevisto) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Error interno: " + (e && e.message ? e.message : e) };
  }
}

/* =====================================================================
   ACCIÓN · Botón "Agregar ciclo"
   ===================================================================== */

/**
 * Agrega un ciclo académico nuevo (una instancia nueva de planificación) a la pestaña Ciclos, que queda ordenada: el
 * último ciclo es el que CU-001 y CU-002 abren por defecto. Solo el director.
 * ⬅ VIENE DE: ConfiguracionVista.html → agregarCiclo().
 * ↩ RESPUESTA: { ciclos } (la lista completa, ordenada).
 * @param {string} ciclo Con el formato AAAA-1 o AAAA-2, por ejemplo "2027-1".
 * @returns {ConfigRespuesta}
 */
function configAgregarCiclo(ciclo) {
  const fallo = mensaje => { throw Object.assign(new Error(mensaje), { configPrevisto: true }); };
  const leer = nombre => { const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); if (!h) fallo("Falta la pestaña \"" + nombre + "\" en la hoja."); return h.getDataRange().getDisplayValues().slice(1); };
  const texto = v => (v === null || v === undefined ? "" : String(v));
  const comoTexto = v => { const s = texto(v); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  try {
    /* PASO 1 · ¿Quién eres? (correo, dominio y tu fila de 📥 "Usuarios"). Para cambiar la configuración hay que ser director. */
    const correo = texto(Session.getActiveUser().getEmail()).trim().toLowerCase();
    if (!correo) fallo("Acceso denegado: cuenta no identificada: Google no informó tu correo. Entra con tu cuenta " + CONFIG_DOMINIO_ + ".");
    if (correo.slice(-CONFIG_DOMINIO_.length) !== CONFIG_DOMINIO_) fallo("Acceso denegado: cuenta fuera del dominio: solo pueden entrar cuentas " + CONFIG_DOMINIO_ + ".");
    const filaUsuario = leer("Usuarios").filter(x => texto(x[0]).trim().toLowerCase() === correo)[0], rol = filaUsuario ? texto(filaUsuario[1]).trim().toLowerCase() : "";
    if (rol !== "coordinador" && rol !== "director") fallo("Acceso denegado: cuenta sin rol: " + correo + " no figura como coordinador ni director en la pestaña Usuarios.");
    if (rol !== "director") fallo("Solo el director de departamento puede cambiar la configuración.");

    /* PASO 2 · ¿Qué ciclo? Año de 4 cifras, guion y 1 o 2. */
    ciclo = texto(ciclo).trim();
    if (!/^\d{4}-[12]$/.test(ciclo)) fallo("El ciclo debe tener el formato AAAA-1 o AAAA-2, por ejemplo 2027-1.");

    /* PASO 3 · 🔒 CANDADO. */
    const candado = LockService.getScriptLock();
    try { candado.waitLock(10000); } catch (e) { fallo("La hoja está ocupada con otro guardado; vuelve a intentarlo en unos segundos."); }
    try {
      /* 3a · 📥 SHEET · LEE "Ciclos": no se repite un ciclo. */
      const ciclos = leer("Ciclos").map(x => texto(x[0]).trim()).filter(String);
      if (ciclos.indexOf(ciclo) >= 0) fallo("El ciclo " + ciclo + " ya existe.");

      /* 3b · 📤 SHEET · ESCRIBE la columna de ciclos ordenada (2026-1, 2026-2, 2027-1…) desde la fila 2, con formato de
         texto (@) para que el Sheet no tome "2027-1" como una fecha. La lista solo crece, así que no quedan filas viejas. */
      const lista = ciclos.concat([ciclo]).sort();
      const hojaCiclos = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Ciclos");
      hojaCiclos.getRange(2, 1, lista.length, 1).setNumberFormat("@").setValues(lista.map(c => [comoTexto(c)]));

      /* PASO 4 · ↩ RESPUESTA. ➡ SIGUE EN ConfiguracionVista.html → agregarCiclo(): repinta la tabla de ciclos. */
      return { ok: true, datos: { ciclos: lista } };
    } finally { candado.releaseLock(); }
  } catch (e) {
    if (e && e.configPrevisto) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Error interno: " + (e && e.message ? e.message : e) };
  }
}

/* =====================================================================
   ACCIÓN · Botón "Guardar" del formulario de carrera (nueva o editada)
   ===================================================================== */

/**
 * Agrega una carrera a la pestaña Carreras, o cambia el nombre y el departamento de una que existe (la sigla no
 * cambia: con ella se guardan sus planes y sus cargas). Solo el director.
 * ⬅ VIENE DE: ConfiguracionVista.html → guardarCarrera().
 * ↩ RESPUESTA: { carreras } (la lista completa).
 * @param {{sigla: string, nombre: string, departamento: string}} carrera
 * @param {boolean} nueva true para agregarla; false para editar la de esa sigla.
 * @returns {ConfigRespuesta}
 */
function configGuardarCarrera(carrera, nueva) {
  const fallo = mensaje => { throw Object.assign(new Error(mensaje), { configPrevisto: true }); };
  const leer = nombre => { const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); if (!h) fallo("Falta la pestaña \"" + nombre + "\" en la hoja."); return h.getDataRange().getDisplayValues().slice(1); };
  const texto = v => (v === null || v === undefined ? "" : String(v));
  const comoTexto = v => { const s = texto(v); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  try {
    /* PASO 1 · ¿Quién eres? (correo, dominio y tu fila de 📥 "Usuarios"). Para cambiar la configuración hay que ser director. */
    const correo = texto(Session.getActiveUser().getEmail()).trim().toLowerCase();
    if (!correo) fallo("Acceso denegado: cuenta no identificada: Google no informó tu correo. Entra con tu cuenta " + CONFIG_DOMINIO_ + ".");
    if (correo.slice(-CONFIG_DOMINIO_.length) !== CONFIG_DOMINIO_) fallo("Acceso denegado: cuenta fuera del dominio: solo pueden entrar cuentas " + CONFIG_DOMINIO_ + ".");
    const filaUsuario = leer("Usuarios").filter(x => texto(x[0]).trim().toLowerCase() === correo)[0], rol = filaUsuario ? texto(filaUsuario[1]).trim().toLowerCase() : "";
    if (rol !== "coordinador" && rol !== "director") fallo("Acceso denegado: cuenta sin rol: " + correo + " no figura como coordinador ni director en la pestaña Usuarios.");
    if (rol !== "director") fallo("Solo el director de departamento puede cambiar la configuración.");

    /* PASO 2 · Los datos: sigla de 2 a 6 letras, nombre de hasta 100 caracteres y departamento de 2 a 10 letras (DIMA…). */
    const c = carrera && typeof carrera === "object" ? carrera : {};
    const sigla = texto(c.sigla).trim().toUpperCase(), nombre = texto(c.nombre).replace(/\s+/g, " ").trim(), departamento = texto(c.departamento).trim().toUpperCase();
    if (!/^[A-Z]{2,6}$/.test(sigla)) fallo("La sigla debe tener de 2 a 6 letras, por ejemplo ING.");
    if (!nombre || nombre.length > 100) fallo("Escribe el nombre de la carrera (hasta 100 caracteres).");
    if (!/^[A-Z]{2,10}$/.test(departamento)) fallo("El departamento debe tener de 2 a 10 letras, por ejemplo DIMA.");

    /* PASO 3 · 🔒 CANDADO. */
    const candado = LockService.getScriptLock();
    try { candado.waitLock(10000); } catch (e) { fallo("La hoja está ocupada con otro guardado; vuelve a intentarlo en unos segundos."); }
    try {
      /* 3a · 📥 SHEET · LEE "Carreras": una carrera nueva no puede repetir sigla; una editada tiene que existir. */
      const filas = leer("Carreras");
      const i = filas.findIndex(x => texto(x[0]).trim().toUpperCase() === sigla);
      if (nueva && i >= 0) fallo("Ya existe la carrera " + sigla + ".");
      if (!nueva && i < 0) fallo("No existe la carrera " + sigla + ".");

      /* 3b · 📤 SHEET · ESCRIBE [sigla, nombre, departamento]: reescribe su fila o agrega una al final, con formato de texto (@). */
      const celdas = [sigla, nombre, departamento].map(comoTexto);
      const hojaCarreras = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Carreras");
      let fila = i >= 0 ? i + 2 : 0;
      if (!fila) { hojaCarreras.appendRow(celdas); fila = hojaCarreras.getLastRow(); }
      hojaCarreras.getRange(fila, 1, 1, celdas.length).setNumberFormat("@").setValues([celdas]);

      /* PASO 4 · ↩ RESPUESTA. ➡ SIGUE EN ConfiguracionVista.html → guardarCarrera(): cierra el formulario y repinta la tabla. */
      const carreras = leer("Carreras").map(x => ({ sigla: texto(x[0]).trim().toUpperCase(), nombre: texto(x[1]).trim(), departamento: texto(x[2]).trim().toUpperCase() }))
        .filter(x => x.sigla);
      return { ok: true, datos: { carreras } };
    } finally { candado.releaseLock(); }
  } catch (e) {
    if (e && e.configPrevisto) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Error interno: " + (e && e.message ? e.message : e) };
  }
}

/* =====================================================================
   ACCIÓN · Botón "Guardar" del formulario de cuenta (nueva o editada)
   ===================================================================== */

/**
 * Agrega una cuenta a la pestaña Usuarios, o cambia el rol, las carreras o el departamento de una que existe (el
 * correo no cambia). El coordinador lleva carreras (siglas de la pestaña Carreras); el director, un departamento.
 * Nadie puede cambiar su propio rol. Solo el director.
 * ⬅ VIENE DE: ConfiguracionVista.html → guardarUsuario().
 * ↩ RESPUESTA: { usuarios } (la lista completa).
 * @param {{correo: string, rol: string, carreras: string, departamento: string}} usuario
 * @param {boolean} nuevo true para agregarla; false para editar la de ese correo.
 * @returns {ConfigRespuesta}
 */
function configGuardarUsuario(usuario, nuevo) {
  const fallo = mensaje => { throw Object.assign(new Error(mensaje), { configPrevisto: true }); };
  const leer = nombre => { const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); if (!h) fallo("Falta la pestaña \"" + nombre + "\" en la hoja."); return h.getDataRange().getDisplayValues().slice(1); };
  const texto = v => (v === null || v === undefined ? "" : String(v));
  const comoTexto = v => { const s = texto(v); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  try {
    /* PASO 1 · ¿Quién eres? (correo, dominio y tu fila de 📥 "Usuarios"). Para cambiar la configuración hay que ser director. */
    const correo = texto(Session.getActiveUser().getEmail()).trim().toLowerCase();
    if (!correo) fallo("Acceso denegado: cuenta no identificada: Google no informó tu correo. Entra con tu cuenta " + CONFIG_DOMINIO_ + ".");
    if (correo.slice(-CONFIG_DOMINIO_.length) !== CONFIG_DOMINIO_) fallo("Acceso denegado: cuenta fuera del dominio: solo pueden entrar cuentas " + CONFIG_DOMINIO_ + ".");
    const filaUsuario = leer("Usuarios").filter(x => texto(x[0]).trim().toLowerCase() === correo)[0], rol = filaUsuario ? texto(filaUsuario[1]).trim().toLowerCase() : "";
    if (rol !== "coordinador" && rol !== "director") fallo("Acceso denegado: cuenta sin rol: " + correo + " no figura como coordinador ni director en la pestaña Usuarios.");
    if (rol !== "director") fallo("Solo el director de departamento puede cambiar la configuración.");

    /* PASO 2 · Los datos: correo de la universidad, rol coordinador o director. */
    const u = usuario && typeof usuario === "object" ? usuario : {};
    const cuenta = texto(u.correo).trim().toLowerCase(), rolNuevo = texto(u.rol).trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@ulasalle\.edu\.pe$/.test(cuenta)) fallo("El correo debe ser una cuenta " + CONFIG_DOMINIO_ + ".");
    if (rolNuevo !== "coordinador" && rolNuevo !== "director") fallo("El rol debe ser coordinador o director.");
    if (cuenta === correo && rolNuevo !== rol) fallo("No puedes cambiar tu propio rol.");

    /* PASO 3 · 📥 SHEET · LEE "Carreras". El coordinador lleva sus carreras (siglas que existen, separadas por coma) y ningún
       departamento; el director, su departamento y ninguna carrera. Los dos pueden quedar vacíos (CU-001 FA-004, CU-002 FA-004). */
    const siglas = leer("Carreras").map(x => texto(x[0]).trim().toUpperCase()).filter(String);
    const carreras = rolNuevo === "coordinador" ? texto(u.carreras).split(",").map(s => s.trim().toUpperCase()).filter(String) : [];
    const desconocidas = carreras.filter(s => siglas.indexOf(s) < 0);
    if (desconocidas.length) fallo("No existe la carrera " + desconocidas.join(", ") + " en la pestaña Carreras.");
    const departamento = rolNuevo === "director" ? texto(u.departamento).trim().toUpperCase() : "";
    if (departamento && !/^[A-Z]{2,10}$/.test(departamento)) fallo("El departamento debe tener de 2 a 10 letras, por ejemplo DIMA.");

    /* PASO 4 · 🔒 CANDADO. */
    const candado = LockService.getScriptLock();
    try { candado.waitLock(10000); } catch (e) { fallo("La hoja está ocupada con otro guardado; vuelve a intentarlo en unos segundos."); }
    try {
      /* 4a · 📥 SHEET · LEE "Usuarios": una cuenta nueva no puede repetirse; una editada tiene que existir. */
      const filas = leer("Usuarios");
      const i = filas.findIndex(x => texto(x[0]).trim().toLowerCase() === cuenta);
      if (nuevo && i >= 0) fallo("La cuenta " + cuenta + " ya está en la pestaña Usuarios.");
      if (!nuevo && i < 0) fallo("La cuenta " + cuenta + " no está en la pestaña Usuarios.");

      /* 4b · 📤 SHEET · ESCRIBE [correo, rol, carreras, departamento]: reescribe su fila o agrega una al final (texto, @). */
      const celdas = [cuenta, rolNuevo, carreras.filter((s, k, l) => l.indexOf(s) === k).join(", "), departamento].map(comoTexto);
      const hojaUsuarios = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Usuarios");
      let fila = i >= 0 ? i + 2 : 0;
      if (!fila) { hojaUsuarios.appendRow(celdas); fila = hojaUsuarios.getLastRow(); }
      hojaUsuarios.getRange(fila, 1, 1, celdas.length).setNumberFormat("@").setValues([celdas]);

      /* PASO 5 · ↩ RESPUESTA. ➡ SIGUE EN ConfiguracionVista.html → guardarUsuario(): cierra el formulario y repinta la tabla. */
      const usuarios = leer("Usuarios").map(x => ({ correo: texto(x[0]).trim().toLowerCase(), rol: texto(x[1]).trim().toLowerCase(), carreras: texto(x[2]).trim(),
        departamento: texto(x[3]).trim().toUpperCase() })).filter(x => x.correo);
      return { ok: true, datos: { usuarios } };
    } finally { candado.releaseLock(); }
  } catch (e) {
    if (e && e.configPrevisto) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Error interno: " + (e && e.message ? e.message : e) };
  }
}

/* =====================================================================
   ACCIÓN · Botón "Quitar" de una cuenta
   ===================================================================== */

/**
 * Quita una cuenta de la pestaña Usuarios: desde ese momento ve "Acceso denegado". Nadie puede quitar su propia
 * cuenta. Solo el director.
 * ⬅ VIENE DE: ConfiguracionVista.html → quitarUsuario(u).
 * ↩ RESPUESTA: { usuarios } (la lista completa).
 * @param {string} cuenta El correo que se quita.
 * @returns {ConfigRespuesta}
 */
function configQuitarUsuario(cuenta) {
  const fallo = mensaje => { throw Object.assign(new Error(mensaje), { configPrevisto: true }); };
  const leer = nombre => { const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); if (!h) fallo("Falta la pestaña \"" + nombre + "\" en la hoja."); return h.getDataRange().getDisplayValues().slice(1); };
  const texto = v => (v === null || v === undefined ? "" : String(v));
  try {
    /* PASO 1 · ¿Quién eres? (correo, dominio y tu fila de 📥 "Usuarios"). Para cambiar la configuración hay que ser director. */
    const correo = texto(Session.getActiveUser().getEmail()).trim().toLowerCase();
    if (!correo) fallo("Acceso denegado: cuenta no identificada: Google no informó tu correo. Entra con tu cuenta " + CONFIG_DOMINIO_ + ".");
    if (correo.slice(-CONFIG_DOMINIO_.length) !== CONFIG_DOMINIO_) fallo("Acceso denegado: cuenta fuera del dominio: solo pueden entrar cuentas " + CONFIG_DOMINIO_ + ".");
    const filaUsuario = leer("Usuarios").filter(x => texto(x[0]).trim().toLowerCase() === correo)[0], rol = filaUsuario ? texto(filaUsuario[1]).trim().toLowerCase() : "";
    if (rol !== "coordinador" && rol !== "director") fallo("Acceso denegado: cuenta sin rol: " + correo + " no figura como coordinador ni director en la pestaña Usuarios.");
    if (rol !== "director") fallo("Solo el director de departamento puede cambiar la configuración.");

    /* PASO 2 · ¿Qué cuenta? No la tuya: te quedarías sin acceso. */
    cuenta = texto(cuenta).trim().toLowerCase();
    if (cuenta === correo) fallo("No puedes quitar tu propia cuenta.");

    /* PASO 3 · 🔒 CANDADO. */
    const candado = LockService.getScriptLock();
    try { candado.waitLock(10000); } catch (e) { fallo("La hoja está ocupada con otro guardado; vuelve a intentarlo en unos segundos."); }
    try {
      /* 3a · 📥 SHEET · LEE "Usuarios": la fila de esa cuenta. */
      const filas = leer("Usuarios");
      const i = filas.findIndex(x => texto(x[0]).trim().toLowerCase() === cuenta);
      if (i < 0) fallo("La cuenta " + cuenta + " no está en la pestaña Usuarios.");

      /* 3b · 🗑 SHEET · BORRA su fila. Si es la última de la pestaña, el Sheet no deja borrarla y se vacía en su lugar. */
      const hojaUsuarios = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Usuarios");
      try { hojaUsuarios.deleteRow(i + 2); }
      catch (e) { hojaUsuarios.getRange(i + 2, 1, 1, 4).setNumberFormat("@").setValues([["", "", "", ""]]); }

      /* PASO 4 · ↩ RESPUESTA. ➡ SIGUE EN ConfiguracionVista.html → quitarUsuario(u): repinta la tabla. */
      const usuarios = leer("Usuarios").map(x => ({ correo: texto(x[0]).trim().toLowerCase(), rol: texto(x[1]).trim().toLowerCase(), carreras: texto(x[2]).trim(),
        departamento: texto(x[3]).trim().toUpperCase() })).filter(x => x.correo);
      return { ok: true, datos: { usuarios } };
    } finally { candado.releaseLock(); }
  } catch (e) {
    if (e && e.configPrevisto) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Error interno: " + (e && e.message ? e.message : e) };
  }
}

/* =====================================================================
   ACCIÓN · Botón "Guardar" del formulario de docente (nuevo o editado)
   ===================================================================== */

/**
 * Agrega un docente al catálogo (pestaña Docentes), o cambia los datos que usan las reglas de la carga de uno que
 * existe (el nombre no cambia: con él se guardan sus asignaciones). Solo el director.
 * ⬅ VIENE DE: ConfiguracionVista.html → guardarDocente().
 * ↩ RESPUESTA: { docentes } (la lista completa).
 * @param {{docente: string, departamento: string, condicion: string, dedicacion: string, cargo: string, tcOtra: string, noLectivas: string}} docente
 * @param {boolean} nuevo true para agregarlo; false para editar el de ese nombre.
 * @returns {ConfigRespuesta}
 */
function configGuardarDocente(docente, nuevo) {
  const fallo = mensaje => { throw Object.assign(new Error(mensaje), { configPrevisto: true }); };
  const leer = nombre => { const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); if (!h) fallo("Falta la pestaña \"" + nombre + "\" en la hoja."); return h.getDataRange().getDisplayValues().slice(1); };
  const texto = v => (v === null || v === undefined ? "" : String(v));
  const comoTexto = v => { const s = texto(v); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  /* Nombre para comparar, como en la carga docente: sin tildes, mayúsculas, sin comas ni puntos ("PÉREZ, Juan." = "PEREZ JUAN"). */
  const claveDocente = s => texto(s).replace(/[.,]/g, " ").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
  try {
    /* PASO 1 · ¿Quién eres? (correo, dominio y tu fila de 📥 "Usuarios"). Para cambiar la configuración hay que ser director. */
    const correo = texto(Session.getActiveUser().getEmail()).trim().toLowerCase();
    if (!correo) fallo("Acceso denegado: cuenta no identificada: Google no informó tu correo. Entra con tu cuenta " + CONFIG_DOMINIO_ + ".");
    if (correo.slice(-CONFIG_DOMINIO_.length) !== CONFIG_DOMINIO_) fallo("Acceso denegado: cuenta fuera del dominio: solo pueden entrar cuentas " + CONFIG_DOMINIO_ + ".");
    const filaUsuario = leer("Usuarios").filter(x => texto(x[0]).trim().toLowerCase() === correo)[0], rol = filaUsuario ? texto(filaUsuario[1]).trim().toLowerCase() : "";
    if (rol !== "coordinador" && rol !== "director") fallo("Acceso denegado: cuenta sin rol: " + correo + " no figura como coordinador ni director en la pestaña Usuarios.");
    if (rol !== "director") fallo("Solo el director de departamento puede cambiar la configuración.");

    /* PASO 2 · Los datos, con los valores que entienden las reglas A08–A15: dedicación TC o TP, TC en otra universidad Sí o
       No, horas no lectivas de 0 a 40 (o vacío). */
    const d = docente && typeof docente === "object" ? docente : {};
    const nombre = texto(d.docente).replace(/\s+/g, " ").trim(), departamento = texto(d.departamento).trim().toUpperCase();
    const condicion = texto(d.condicion).replace(/\s+/g, " ").trim(), dedicacion = texto(d.dedicacion).trim().toUpperCase();
    const cargo = texto(d.cargo).replace(/\s+/g, " ").trim(), tcOtra = texto(d.tcOtra).trim(), noLectivas = texto(d.noLectivas).trim().replace(",", ".");
    if (!nombre || nombre.length > 120) fallo("Escribe los apellidos y nombres del docente (hasta 120 caracteres).");
    if (!/^[A-Z]{2,10}$/.test(departamento)) fallo("El departamento debe tener de 2 a 10 letras, por ejemplo DIMA.");
    if (condicion.length > 40) fallo("La condición admite hasta 40 caracteres.");
    if (["", "TC", "TP"].indexOf(dedicacion) < 0) fallo("La dedicación debe ser TC o TP.");
    if (cargo.length > 60) fallo("El cargo admite hasta 60 caracteres.");
    if (["", "Sí", "No"].indexOf(tcOtra) < 0) fallo("TC en otra universidad debe ser Sí o No.");
    if (noLectivas && !(/^\d+(\.\d+)?$/.test(noLectivas) && Number(noLectivas) <= 40)) fallo("Las horas no lectivas deben ser un número de 0 a 40.");

    /* PASO 3 · 🔒 CANDADO. */
    const candado = LockService.getScriptLock();
    try { candado.waitLock(10000); } catch (e) { fallo("La hoja está ocupada con otro guardado; vuelve a intentarlo en unos segundos."); }
    try {
      /* 3a · 📥 SHEET · LEE "Docentes": un docente nuevo no puede repetir nombre (comparado sin tildes, comas ni puntos);
         uno editado tiene que existir. */
      const filas = leer("Docentes");
      const i = filas.findIndex(x => claveDocente(x[0]) === claveDocente(nombre));
      if (nuevo && i >= 0) fallo("El docente " + texto(filas[i][0]).trim() + " ya está en la pestaña Docentes.");
      if (!nuevo && i < 0) fallo("El docente " + nombre + " no está en la pestaña Docentes.");

      /* 3b · 📤 SHEET · ESCRIBE [DOCENTE, DEPARTAMENTO, CONDICION, DEDICACION, CARGO, TC_OTRA_UNIV, NO_LECTIVAS]: reescribe
         su fila (con el nombre tal como estaba) o agrega una al final, con formato de texto (@). */
      const celdas = [i >= 0 ? texto(filas[i][0]).trim() : nombre, departamento, condicion, dedicacion, cargo, tcOtra, noLectivas].map(comoTexto);
      const hojaDocentes = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Docentes");
      let fila = i >= 0 ? i + 2 : 0;
      if (!fila) { hojaDocentes.appendRow(celdas); fila = hojaDocentes.getLastRow(); }
      hojaDocentes.getRange(fila, 1, 1, celdas.length).setNumberFormat("@").setValues([celdas]);

      /* PASO 4 · ↩ RESPUESTA. ➡ SIGUE EN ConfiguracionVista.html → guardarDocente(): cierra el formulario y repinta la tabla. */
      const docentes = leer("Docentes").map(x => ({ docente: texto(x[0]).replace(/\s+/g, " ").trim(), departamento: texto(x[1]).trim().toUpperCase(),
        condicion: texto(x[2]).trim(), dedicacion: texto(x[3]).trim().toUpperCase(), cargo: texto(x[4]).trim(), tcOtra: texto(x[5]).trim(),
        noLectivas: texto(x[6]).trim() })).filter(x => x.docente);
      return { ok: true, datos: { docentes } };
    } finally { candado.releaseLock(); }
  } catch (e) {
    if (e && e.configPrevisto) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Error interno: " + (e && e.message ? e.message : e) };
  }
}
