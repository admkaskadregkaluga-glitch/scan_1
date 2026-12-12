
const SHEET_NAME = 'Лист1';      // сюда пишутся новые сканы
const DATA_SHEET = 'Данные';     // отсюда читается список и сюда пишутся правки
const SECRET = 'мой-секрет-123'; // тот же ключ, что на странице

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
function text_(s) {
  return ContentService.createTextOutput(s);
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.secret !== SECRET) return json_({ error: 'Неверный ключ' });
  if (p.action !== 'rows') return json_({ error: 'Неизвестное действие' });

  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(DATA_SHEET);
  const last = sh.getLastRow();
  if (last < 2) return json_([]);
  const rows = sh.getRange(1, 1, last, 12).getValues(); // A–L
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === '') continue;
    out.push({
      n: i + 1, // номер строки в таблице — нужен для редактирования
      // начальные данные A–F
      a: rows[i][0], b: rows[i][1], c: rows[i][2], d: rows[i][3], e: rows[i][4], f: rows[i][5],
      // заполняемые данные G–L
      g: rows[i][6], h: rows[i][7], i: rows[i][8], j: rows[i][9], k: rows[i][10], l: rows[i][11]
    });
  }
  return json_(out);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) throw new Error('Неверный ключ');

    if (data.kind === 'edit') return text_(editRow_(data));
    return text_(addEntry_(data));
  } catch (err) {
    return text_('ERR: ' + err.message);
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

function editRow_(data) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(DATA_SHEET);
  const row = parseInt(data.row, 10);
  if (!row || row < 2 || row > sh.getLastRow()) throw new Error('Неверный номер строки');

  const num = function(v) {
    if (v === undefined || v === null || String(v).trim() === '') return '';
    const n = Number(String(v).replace(',', '.'));
    if (isNaN(n)) throw new Error('Не число: ' + v);
    return n;
  };
  const str = function(v) { return v === undefined || v === null ? '' : String(v); };

  // G: СИП, H: Тип, I: Штрихкод, J: Пломба, K: Гео, L: Примечание
  const range = sh.getRange(row, 7, 1, 6);
  range.setNumberFormats([['General', '@', '@', 'General', '@', '@']]);
  range.setValues([[
    num(data.sip), str(data.tip), str(data.code),
    num(data.plomba), str(data.geo), str(data.note)
  ]]);
  return 'OK';
}

function addEntry_(data) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);

  // Дедупликация: если id уже записан — повтор не создаёт новую строку
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (ids[i][0] === data.id) return 'OK';
    }
  }

  const row = lastRow + 1;
  sheet.getRange(row, 4).setNumberFormat('@'); // штрихкод как текст, без потери нулей
  sheet.getRange(row, 1, 1, 6).setValues([[
    data.id || '',
    data.scannedAt || new Date(),
    data.kind || '',
    data.code || '',
    data.format || '',
    data.text || ''
  ]]);
  return 'OK';
}
