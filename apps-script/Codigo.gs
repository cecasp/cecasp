/* Entrega a la web las noticias marcadas «Publicar» y sus fotos. La hoja y la carpeta quedan privadas.
   Está dentro de la hoja «Noticias web CECASP» (Extensiones > Apps Script) y publicado como aplicación web:
   Ejecutar como: yo (cuenta del CECASP) · Quién tiene acceso: cualquier usuario.
   .../exec            devuelve {filas:[encabezado, fila, ...]}, solo con las filas marcadas
   .../exec?foto=ID    devuelve {tipo, datos} de una foto, solo si la usa una noticia marcada */
var PESTANA = 'Noticias', SI = ['true', 'verdadero', 'si', 'x', '1'], MAX_FOTO = 15e6;

function doGet(e) {
  var r;
  try {
    var filas = publicadas(), id = e && e.parameter && e.parameter.foto;
    r = id ? foto(String(id), filas) : { filas: filas };
  } catch (err) {
    console.error(err);
    r = { error: 'no disponible' };
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function simple(t) {
  return String(t).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function publicadas() {
  var filas = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PESTANA).getDataRange().getDisplayValues();
  var p = filas[0].map(simple).indexOf('publicar');
  if (p < 0) throw new Error('Falta la columna Publicar');
  return filas.filter(function (f, i) { return i === 0 || SI.indexOf(simple(f[p])) >= 0; });
}

function foto(id, filas) {
  var c = filas[0].map(simple).indexOf('foto');
  var usada = c >= 0 && filas.slice(1).some(function (f) {
    var m = /(?:\/d\/|[?&]id=)([\w-]{20,})/.exec(f[c]);
    return m && m[1] === id;
  });
  if (!usada) return { error: 'no disponible' };
  var a = Drive.Files.get(id, { fields: 'mimeType,size,thumbnailLink', supportsAllDrives: true }), b;
  if (!/^image\//.test(a.mimeType)) return { error: 'no es una foto' };
  try {   // copia en tamaño web; también convierte las fotos HEIC de iPhone
    b = UrlFetchApp.fetch(a.thumbnailLink.replace(/=s\d+$/, '=s1600'),
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }).getBlob();
  } catch (err) {
    if (Number(a.size) > MAX_FOTO) return { error: 'la foto es demasiado grande' };
    b = DriveApp.getFileById(id).getBlob();
  }
  return { tipo: b.getContentType(), datos: Utilities.base64Encode(b.getBytes()) };
}
