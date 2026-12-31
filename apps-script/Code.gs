var LIVROS_HEADERS = [
  'id', 'isbn', 'titulo', 'autores', 'capa', 'paginas', 'editora', 'publicado_em',
  'idioma', 'categorias', 'descricao', 'status', 'ordem', 'pagina_atual', 'nota',
  'resenha', 'inicio', 'fim', 'criado_em', 'atualizado_em'
];

var PROGRESSO_HEADERS = ['id', 'livro_id', 'pagina', 'data'];

function getExpectedToken_() {
  return PropertiesService.getScriptProperties().getProperty('SYNC_TOKEN') || 'defina-o-token-nas-propriedades';
}

function ensureSheets_(ss) {
  var livros = ss.getSheetByName('livros');
  if (!livros) livros = ss.insertSheet('livros');
  var progresso = ss.getSheetByName('progresso');
  if (!progresso) progresso = ss.insertSheet('progresso');
  if (livros.getLastRow() === 0) livros.appendRow(LIVROS_HEADERS);
  if (progresso.getLastRow() === 0) progresso.appendRow(PROGRESSO_HEADERS);
  return { livros: livros, progresso: progresso };
}

function rowToBook_(row) {
  var obj = {};
  for (var i = 0; i < LIVROS_HEADERS.length; i++) {
    obj[LIVROS_HEADERS[i]] = row[i] !== undefined && row[i] !== null ? row[i] : '';
  }
  obj.paginas = Number(obj.paginas) || 0;
  obj.ordem = Number(obj.ordem) || 0;
  obj.pagina_atual = Number(obj.pagina_atual) || 0;
  obj.nota = obj.nota === '' ? null : Number(obj.nota);
  return obj;
}

function bookToRow_(book) {
  var row = [];
  for (var i = 0; i < LIVROS_HEADERS.length; i++) {
    var key = LIVROS_HEADERS[i];
    var val = book[key];
    row.push(val === null || val === undefined ? '' : val);
  }
  return row;
}

function listAll_(sheet) {
  var last = sheet.getLastRow();
  if (last <= 1) return [];
  var values = sheet.getRange(2, 1, last - 1, LIVROS_HEADERS.length).getValues();
  return values.map(rowToBook_);
}

function listProgress_(sheet) {
  var last = sheet.getLastRow();
  if (last <= 1) return [];
  var values = sheet.getRange(2, 1, last - 1, PROGRESSO_HEADERS.length).getValues();
  return values.map(function (row) {
    return {
      id: row[0],
      livro_id: row[1],
      pagina: Number(row[2]) || 0,
      data: row[3]
    };
  });
}

function findBookRow_(sheet, id) {
  var last = sheet.getLastRow();
  for (var r = 2; r <= last; r++) {
    if (sheet.getRange(r, 1).getValue() === id) return r;
  }
  return -1;
}

function upsertBook_(sheet, book) {
  var row = bookToRow_(book);
  var idx = findBookRow_(sheet, book.id);
  if (idx > 0) {
    sheet.getRange(idx, 1, 1, row.length).setValues([row]);
  } else {
    sheet.appendRow(row);
  }
}

function handleRequest_(body) {
  var data = typeof body === 'string' ? JSON.parse(body) : body;
  if (!data.token || data.token !== getExpectedToken_()) {
    return { ok: false, error: 'unauthorized' };
  }
  var sheets = ensureSheets_(SpreadsheetApp.getActiveSpreadsheet());
  var action = data.action;
  if (action === 'list') {
    return {
      ok: true,
      livros: listAll_(sheets.livros),
      progresso: listProgress_(sheets.progresso)
    };
  }
  if (action === 'upsertBook') {
    var book = data.payload;
    if (!book || !book.id || !book.titulo) {
      return { ok: false, error: 'invalid book' };
    }
    upsertBook_(sheets.livros, book);
    return { ok: true };
  }
  if (action === 'deleteBook') {
    var id = data.payload && data.payload.id;
    var row = findBookRow_(sheets.livros, id);
    if (row > 0) sheets.livros.deleteRow(row);
    return { ok: true };
  }
  if (action === 'logProgress') {
    var entry = data.payload;
    if (!entry || !entry.id) return { ok: false, error: 'invalid progress' };
    sheets.progresso.appendRow([entry.id, entry.livro_id, entry.pagina, entry.data]);
    return { ok: true };
  }
  if (action === 'reorder') {
    var ids = (data.payload && data.payload.ids) || [];
    for (var i = 0; i < ids.length; i++) {
      var bookRow = findBookRow_(sheets.livros, ids[i]);
      if (bookRow > 0) {
        sheets.livros.getRange(bookRow, 13).setValue(i + 1);
        sheets.livros.getRange(bookRow, 20).setValue(new Date().toISOString());
      }
    }
    return { ok: true };
  }
  return { ok: false, error: 'unknown action' };
}

function doPost(e) {
  try {
    var body = e.postData && e.postData.contents ? e.postData.contents : '{}';
    var result = handleRequest_(body);
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput('Leituras sync endpoint. Use POST.')
    .setMimeType(ContentService.MimeType.TEXT);
}