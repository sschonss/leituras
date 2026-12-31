const LIVROS_HEADERS = [
  'id',
  'isbn',
  'titulo',
  'autores',
  'capa',
  'paginas',
  'editora',
  'publicado_em',
  'idioma',
  'categorias',
  'descricao',
  'status',
  'ordem',
  'pagina_atual',
  'nota',
  'resenha',
  'inicio',
  'fim',
  'criado_em',
  'atualizado_em',
]

const PROGRESSO_HEADERS = ['id', 'livro_id', 'pagina', 'data']

export function createSheetMock() {
  const sheets = new Map()

  const getSheet = (name, headers) => {
    if (!sheets.has(name)) {
      sheets.set(name, { name, headers, rows: [] })
    }
    const sh = sheets.get(name)
    if (sh.rows.length === 0) {
      sh.rows.push([...headers])
    }
    return sh
  }

  return {
    getSheetByName(name) {
      if (name === 'livros') return wrap(getSheet('livros', LIVROS_HEADERS))
      if (name === 'progresso') return wrap(getSheet('progresso', PROGRESSO_HEADERS))
      return null
    },
    insertSheet(name) {
      const headers = name === 'livros' ? LIVROS_HEADERS : PROGRESSO_HEADERS
      return wrap(getSheet(name, headers))
    },
    _sheets: sheets,
  }
}

function wrap(sh) {
  return {
    getLastRow() {
      return sh.rows.length
    },
    getLastColumn() {
      return sh.headers.length
    },
    appendRow(row) {
      sh.rows.push(row)
    },
    getRange(row, col, numRows, numCols) {
      const r0 = row - 1
      const c0 = col - 1
      const data = []
      for (let r = 0; r < (numRows ?? 1); r++) {
        const line = []
        for (let c = 0; c < (numCols ?? 1); c++) {
          line.push(sh.rows[r0 + r]?.[c0 + c] ?? '')
        }
        data.push(line)
      }
      return {
        getValues: () => data,
        setValues(values) {
          for (let r = 0; r < values.length; r++) {
            if (!sh.rows[r0 + r]) sh.rows[r0 + r] = []
            for (let c = 0; c < values[r].length; c++) {
              sh.rows[r0 + r][c0 + c] = values[r][c]
            }
          }
        },
        getRow() {
          return row
        },
      }
    },
    deleteRow(rowIndex) {
      sh.rows.splice(rowIndex - 1, 1)
    },
    _data: sh,
  }
}

function ensureSheets(spreadsheet) {
  let livros = spreadsheet.getSheetByName('livros')
  if (!livros) livros = spreadsheet.insertSheet('livros')
  let progresso = spreadsheet.getSheetByName('progresso')
  if (!progresso) progresso = spreadsheet.insertSheet('progresso')
  if (livros.getLastRow() === 0) livros.appendRow(LIVROS_HEADERS)
  if (progresso.getLastRow() === 0) progresso.appendRow(PROGRESSO_HEADERS)
  return { livros, progresso }
}

function rowToBook(row) {
  const obj = {}
  LIVROS_HEADERS.forEach((h, i) => {
    obj[h] = row[i] ?? ''
  })
  obj.paginas = Number(obj.paginas) || 0
  obj.ordem = Number(obj.ordem) || 0
  obj.pagina_atual = Number(obj.pagina_atual) || 0
  obj.nota = obj.nota === '' || obj.nota === null ? null : Number(obj.nota)
  return obj
}

function bookToRow(book) {
  return LIVROS_HEADERS.map((h) => {
    const v = book[h]
    if (v === null || v === undefined) return ''
    return v
  })
}

function listAll(sheet) {
  const last = sheet.getLastRow()
  if (last <= 1) return []
  const range = sheet.getRange(2, 1, last - 1, LIVROS_HEADERS.length)
  return range.getValues().map(rowToBook)
}

function listProgress(sheet) {
  const last = sheet.getLastRow()
  if (last <= 1) return []
  const range = sheet.getRange(2, 1, last - 1, PROGRESSO_HEADERS.length)
  return range.getValues().map((row) => ({
    id: row[0],
    livro_id: row[1],
    pagina: Number(row[2]) || 0,
    data: row[3],
  }))
}

function findBookRow(sheet, id) {
  const last = sheet.getLastRow()
  for (let r = 2; r <= last; r++) {
    const cell = sheet.getRange(r, 1, 1, 1).getValues()[0][0]
    if (cell === id) return r
  }
  return -1
}

function upsertBook(sheet, book) {
  const row = bookToRow(book)
  const idx = findBookRow(sheet, book.id)
  if (idx > 0) {
    sheet.getRange(idx, 1, 1, row.length).setValues([row])
  } else {
    sheet.appendRow(row)
  }
}

export function handleRequest(body, spreadsheet, expectedToken) {
  const data = typeof body === 'string' ? JSON.parse(body) : body
  if (!data.token || data.token !== expectedToken) {
    return { ok: false, error: 'unauthorized' }
  }
  const { livros, progresso } = ensureSheets(spreadsheet)
  const action = data.action
  if (action === 'list') {
    return {
      ok: true,
      livros: listAll(livros),
      progresso: listProgress(progresso),
    }
  }
  if (action === 'upsertBook') {
    const book = data.payload
    if (!book || !book.id || !book.titulo) {
      return { ok: false, error: 'invalid book' }
    }
    upsertBook(livros, book)
    return { ok: true }
  }
  if (action === 'deleteBook') {
    const id = data.payload?.id
    const row = findBookRow(livros, id)
    if (row > 0) livros.deleteRow(row)
    return { ok: true }
  }
  if (action === 'logProgress') {
    const entry = data.payload
    if (!entry?.id) return { ok: false, error: 'invalid progress' }
    progresso.appendRow([entry.id, entry.livro_id, entry.pagina, entry.data])
    return { ok: true }
  }
  if (action === 'reorder') {
    const ids = data.payload?.ids ?? []
    ids.forEach((id, index) => {
      const row = findBookRow(livros, id)
      if (row > 0) {
        const ordemCol = LIVROS_HEADERS.indexOf('ordem') + 1
        livros.getRange(row, ordemCol, 1, 1).setValues([[index + 1]])
        const atualizadoCol = LIVROS_HEADERS.indexOf('atualizado_em') + 1
        livros.getRange(row, atualizadoCol, 1, 1).setValues([
          [new Date().toISOString()],
        ])
      }
    })
    return { ok: true }
  }
  return { ok: false, error: 'unknown action' }
}