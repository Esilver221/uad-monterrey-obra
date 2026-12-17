/**
 * UAD Monterrey N7–N9 · Avance de obra (canalización, equipamiento y bitácora)
 *
 * Recibe lo que se registra desde la página y lo guarda en tu Google Drive:
 *
 *   Fotos UAD Monterrey N7-N9/
 *   ├── Registro de obra UAD Monterrey N7-N9      (hoja de cálculo)
 *   │     · Canalización         una fila por avance (metros medidos en campo, accesorios)
 *   │     · Equipamiento         una fila por equipo colocado o metros de cable
 *   │     · Tendidos detección   una fila por tendido de hilos desde el SITE
 *   │     · Bitácoras            una fila por bitácora (folio, incidencias, firmas)
 *   │     · Fotos                cada foto subida, con su enlace
 *   │     · Datos (no editar)    copia completa de cada registro para que la página la lea
 *   ├── Nivel 7/ Nivel 8/ Nivel 9/
 *   │     ├── Canalización · Detección de humo/   N9-D09-sec-1733412345678-1.jpg
 *   │     ├── Equipamiento · CCTV/ …
 *   │     └── Equipamiento · Tendidos de detección/
 *   └── Bitácoras/
 *         └── BIT-0001/  (fotos y firmas)
 *
 * Las carpetas y la hoja se crean solas. Los registros no se borran: si alguno está mal,
 * Administración lo ANULA (pestaña Anulados). Deja de contar en la página y en todos los
 * teléfonos, su fila queda tachada y sus fotos se conservan en Drive.
 * Si llega dos veces el mismo registro (por mala señal), se guarda una sola vez.
 * La CLAVE debe ser idéntica a la de config.js.
 */

const CLAVE = 'uadmty7289';                               // la misma que en config.js
// SHA-256 de la contraseña de Administración (la misma que pide la página); se usa para anular registros
const ADMIN_SHA256 = '2b6070d6d53e4480c50e7f5a7ae3a0470f57ef5c5d861a0b8fb9dbcd7e850915';
const NOMBRE_CARPETA = 'Fotos UAD Monterrey N7-N9';        // carpeta principal en tu Drive
const NOMBRE_HOJA = 'Registro de obra UAD Monterrey N7-N9';
const ZONA = 'America/Monterrey';
const NOMBRE_SCRIPT = 'UAD Monterrey Avance de obra';

const H_DATOS = 'Datos (no editar)';
const H_FOTOS = 'Fotos';
const H_ANULADOS = 'Anulados';
const HOJA_DE = { avances: ['Canalización', 11], equipos: ['Equipamiento', 11], tendidos: ['Tendidos detección', 8], bitacoras: ['Bitácoras', 11] }; // hoja visible y columna del ID
const ENCABEZADOS = {
  'Canalización': ['Fecha', 'Nivel', 'Servicio', 'Sección', 'Diámetro', 'Metros reportados', 'Metros plano', 'Terminada', 'Accesorios', 'Fotos', 'ID'],
  'Equipamiento': ['Fecha', 'Nivel', 'Grupo', 'Equipo', 'Descripción', 'Clave', 'Registro', 'Cantidad', 'Metros', 'Fotos', 'ID'],
  'Tendidos detección': ['Fecha', 'Nivel', 'Ruta', 'Hilos', 'Metros totales', 'Referencia plano (m)', 'Fotos', 'ID'],
  'Bitácoras': ['Fecha', 'Folio', 'Folio de proyecto', 'Proyecto', 'Cliente', 'Reporta', 'Incidencias', 'Contratista', 'Firma cliente', 'Fotos', 'ID'],
  'Fotos': ['Fecha', 'Tipo', 'Nivel', 'Elemento', 'Archivo', 'Enlace', 'ID', 'Archivo Drive'],
  'Datos (no editar)': ['Recibido', 'Tipo', 'ID', 'Registro'],
  'Anulados': ['Fecha', 'Tipo', 'ID', 'Elemento', 'Motivo']
};

// ---------- La página pide todo lo registrado (para ver lo de los otros teléfonos) ----------
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (String(p.clave || '').trim() !== CLAVE) return responder({ ok: false, error: 'clave' });

  const anulados = idsAnulados();
  const registros = [];
  const hd = hojaDe(H_DATOS), n = hd.getLastRow();
  if (n > 1) hd.getRange(2, 2, n - 1, 3).getValues().forEach(r => {
    if (anulados.indexOf(String(r[1])) >= 0) return;
    try { registros.push({ store: String(r[0]), rec: JSON.parse(String(r[2])) }); } catch (err) {}
  });
  const fotos = {};
  const hf = hojaDe(H_FOTOS), m = hf.getLastRow();
  if (m > 1) hf.getRange(2, 7, m - 1, 2).getValues().forEach(r => { if (r[0] && r[1]) fotos[String(r[0])] = String(r[1]); });

  const props = PropertiesService.getScriptProperties();
  return responder({ ok: true, registros: registros, fotos: fotos, anulados: anulados,
    contadores: { folio: Number(props.getProperty('FOLIO_N') || 0), inc: Number(props.getProperty('INC_N') || 0) } });
}

// ---------- La página manda una foto, un registro, pide folio o agrega una firma ----------
function doPost(e) {
  let datos;
  try { datos = JSON.parse(e.postData.contents); }
  catch (err) { return responder({ ok: false, error: 'formato' }); }
  if (String(datos.clave || '').trim() !== CLAVE) return responder({ ok: false, error: 'clave' });

  const lock = LockService.getScriptLock();
  lock.waitLock(28000);
  try {
    if (datos.accion === 'foto') return guardarFoto(datos);
    if (datos.accion === 'registro') return guardarRegistro(datos);
    if (datos.accion === 'reservar') return reservarFolio(datos);
    if (datos.accion === 'firma') return agregarFirma(datos);
    if (datos.accion === 'anular') return anularRegistro(datos);
    return responder({ ok: false, error: 'accion' });
  } finally {
    lock.releaseLock();
  }
}

function guardarFoto(datos) {
  const id = limpiarId(datos.id);
  if (!id || !datos.imagen) return responder({ ok: false, error: 'faltan datos' });
  // si ya se subió (reintento por mala señal) se regresa la misma
  const ya = buscarFila(hojaDe(H_FOTOS), 7, id);
  if (ya) return responder({ ok: true, driveId: String(hojaDe(H_FOTOS).getRange(ya, 8).getValue()), repetida: true });

  const mime = String(datos.mime || 'image/jpeg');
  const ext = mime.indexOf('png') >= 0 ? '.png' : '.jpg';
  let destino = obtenerCarpeta();
  (datos.carpeta || []).forEach(c => { destino = subcarpeta(destino, c); });
  const archivo = destino.createFile(Utilities.newBlob(Utilities.base64Decode(datos.imagen), mime, id.split('/').join('_') + ext));
  // para que la página pueda mostrar la miniatura
  archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  hojaDe(H_FOTOS).appendRow([fechaDe(datos.fecha), limpiar(datos.tipo), limpiar(datos.nivel), limpiar(datos.elemento), archivo.getName(), archivo.getUrl(), id, archivo.getId()]);
  return responder({ ok: true, driveId: archivo.getId() });
}

function guardarRegistro(datos) {
  const id = limpiarId(datos.id), store = limpiar(datos.store);
  if (!id || !datos.rec || ['avances', 'equipos', 'tendidos', 'bitacoras'].indexOf(store) < 0) return responder({ ok: false, error: 'faltan datos' });
  const hd = hojaDe(H_DATOS);
  if (buscarFila(hd, 3, id)) return responder({ ok: true, repetido: true });
  if (buscarFila(hojaDe(H_ANULADOS), 3, id)) return responder({ ok: true, anulado: true }); // llegó tarde de un teléfono sin señal
  const json = JSON.stringify(datos.rec);
  if (json.length > 49000) return responder({ ok: false, error: 'registro muy grande' });
  hd.appendRow([new Date(), store, id, json]);
  if (store === 'bitacoras') {
    const props = PropertiesService.getScriptProperties();
    const r = datos.rec;
    props.setProperty('FOLIO_N', String(Math.max(Number(props.getProperty('FOLIO_N') || 0), Number(r.folioN || 0))));
    const maxInc = (r.incidencias || []).reduce((a, i) => Math.max(a, Number(i.num || 0)), 0);
    props.setProperty('INC_N', String(Math.max(Number(props.getProperty('INC_N') || 0), maxInc)));
  }
  const hoja = String(datos.hoja || '');
  if (ENCABEZADOS[hoja] && Array.isArray(datos.fila)) {
    const fila = datos.fila.slice(0, ENCABEZADOS[hoja].length).map((v, i) => i === 0 ? fechaDe(v) : (typeof v === 'string' ? v.slice(0, 2000) : v));
    hojaDe(hoja).appendRow(fila);
  }
  return responder({ ok: true });
}

// Anular un registro capturado por error (solo Administración). No borra nada:
// lo agrega a la pestaña Anulados, tacha su fila y la página deja de contarlo.
function anularRegistro(datos) {
  if (sha256(String(datos.pw || '')) !== ADMIN_SHA256) return responder({ ok: false, error: 'contraseña de administración incorrecta' });
  const id = limpiarId(datos.id), store = limpiar(datos.store);
  if (!id || !HOJA_DE[store]) return responder({ ok: false, error: 'faltan datos' });
  const ha = hojaDe(H_ANULADOS);
  if (buscarFila(ha, 3, id)) return responder({ ok: true, yaAnulado: true });
  ha.appendRow([new Date(), store, id, limpiar(datos.elemento), limpiar(datos.motivo)]);
  const hv = hojaDe(HOJA_DE[store][0]), f = buscarFila(hv, HOJA_DE[store][1], id);
  if (f) { const rg = hv.getRange(f, 1, 1, hv.getLastColumn()); rg.setFontLine('line-through').setFontColor('#9a9a9a'); rg.getCell(1, 1).setNote('ANULADO: ' + limpiar(datos.motivo)); }
  return responder({ ok: true });
}

function sha256(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

function idsAnulados() {
  const ha = hojaDe(H_ANULADOS), n = ha.getLastRow();
  return n > 1 ? ha.getRange(2, 3, n - 1, 1).getValues().map(r => String(r[0]).trim()).filter(String) : [];
}

// Folio de bitácora e incidencias: consecutivos únicos aunque registren varios teléfonos
function reservarFolio(datos) {
  const props = PropertiesService.getScriptProperties();
  const n = Math.max(1, Math.min(10, Number(datos.n) || 1));
  const folioN = Number(props.getProperty('FOLIO_N') || 0) + 1;
  const inc0 = Number(props.getProperty('INC_N') || 0) + 1;
  props.setProperty('FOLIO_N', String(folioN));
  props.setProperty('INC_N', String(inc0 + n - 1));
  return responder({ ok: true, folioN: folioN, inc0: inc0 });
}

// Firma del residente agregada después (solo si estaba vacía)
function agregarFirma(datos) {
  const id = limpiarId(datos.id);
  const hd = hojaDe(H_DATOS), fila = buscarFila(hd, 3, id);
  if (!fila) return responder({ ok: false, error: 'no existe' });
  const rec = JSON.parse(String(hd.getRange(fila, 4).getValue()));
  if (rec.firmaCli) return responder({ ok: true, yaFirmada: true });
  rec.firmaCli = String(datos.firmaCli || ''); rec.cliNombre = limpiar(datos.cliNombre); rec.cliPuesto = limpiar(datos.cliPuesto);
  rec.cliEmpresa = limpiar(datos.cliEmpresa); rec.fechaFirmaCli = String(datos.fechaFirmaCli || new Date().toISOString());
  hd.getRange(fila, 4).setValue(JSON.stringify(rec));
  const hb = hojaDe('Bitácoras'), fb = buscarFila(hb, 11, id);
  if (fb) hb.getRange(fb, 9).setValue('Sí · ' + rec.cliNombre);
  return responder({ ok: true });
}

// ---------- Carpeta y hoja (se crean solas la primera vez) ----------
function obtenerCarpeta() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('CARPETA_ID');
  if (id) {
    try { const c = DriveApp.getFolderById(id); if (!c.isTrashed()) return c; } catch (err) {}
  }
  const nueva = DriveApp.createFolder(NOMBRE_CARPETA);
  props.setProperty('CARPETA_ID', nueva.getId());
  return nueva;
}

function subcarpeta(padre, nombre) {
  nombre = String(nombre || '').replace(/[\\/]/g, '-').trim().slice(0, 80);
  if (!nombre) return padre;
  const it = padre.getFoldersByName(nombre);
  while (it.hasNext()) { const c = it.next(); if (!c.isTrashed()) return c; }
  return padre.createFolder(nombre);
}

function libro() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('HOJA_ID');
  if (id) {
    try { if (!DriveApp.getFileById(id).isTrashed()) return SpreadsheetApp.openById(id); } catch (err) {}
  }
  const ss = SpreadsheetApp.create(NOMBRE_HOJA);
  DriveApp.getFileById(ss.getId()).moveTo(obtenerCarpeta());
  props.setProperty('HOJA_ID', ss.getId());
  return ss;
}

function hojaDe(nombre) {
  const ss = libro();
  let h = ss.getSheetByName(nombre);
  if (!h) {
    h = ss.insertSheet(nombre);
    const enc = ENCABEZADOS[nombre];
    h.getRange(1, 1, 1, enc.length).setValues([enc]).setFontWeight('bold').setBackground('#2b2f2b').setFontColor('#ffffff');
    h.setFrozenRows(1);
    h.getRange(2, 1, h.getMaxRows() - 1, 1).setNumberFormat('dd/mm/yyyy hh:mm');
    if (nombre === H_DATOS) h.hideSheet();
    const vacia = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1') || ss.getSheetByName('Hoja1');
    if (vacia && ss.getSheets().length > 1) ss.deleteSheet(vacia);
  }
  return h;
}

function buscarFila(hoja, col, valor) {
  if (hoja.getLastRow() < 2) return 0;
  const c = hoja.getRange(2, col, hoja.getLastRow() - 1, 1).createTextFinder(String(valor)).matchEntireCell(true).findNext();
  return c ? c.getRow() : 0;
}

function fechaDe(v) { const d = new Date(v); return isNaN(d.getTime()) ? new Date() : d; }
function limpiar(t) { return String(t == null ? '' : t).replace(/[\r\n\t]/g, ' ').trim().slice(0, 120); }
function limpiarId(t) { return String(t || '').replace(/[^A-Za-z0-9_+./-]/g, '').slice(0, 120); }

// Cada respuesta lleva el nombre del script, para saber cuál está publicado.
function responder(obj) {
  obj.script = NOMBRE_SCRIPT;
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Ejecuta esta función una vez desde el editor: da permisos y crea la carpeta y la hoja con sus pestañas.
function prueba() {
  const c = obtenerCarpeta();
  Object.keys(ENCABEZADOS).forEach(hojaDe);
  Logger.log('Carpeta lista: ' + c.getName() + ' → ' + c.getUrl());
  Logger.log('Hoja lista: ' + libro().getName() + ' → ' + libro().getUrl());
}
