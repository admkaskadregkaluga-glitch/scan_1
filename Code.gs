const SHEET_NAME = 'Лист1';
const SECRET = 'мой-секрет-123'; // тот же ключ, что на странице


function doGet(e) {
  const p = e && e.parameter;
  if (p && p.action === 'rows') {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Данные");
    const rows = sh.getDataRange().getValues();
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === '') continue;
      out.push({
        a: rows[i][0], // первый столбец — заголовок строки
        b: rows[i][1], // дальше 5 столбцов деталей
        c: rows[i][2],
        d: rows[i][3],
        e: rows[i][4],
        f: rows[i][5]
      });
    }
    return ContentService.createTextOutput(JSON.stringify(out))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) throw new Error('Неверный ключ');

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);

    // Дедупликация: если id уже записан — повтор не создаёт новую строку
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < ids.length; i++) {
        if (ids[i][0] === data.id) {
          return ContentService.createTextOutput('OK');
        }
      }
    }

    const row = sheet.getLastRow() + 1;
    sheet.getRange(row, 1).setValue(data.id || ''); // A — id записи
    sheet.getRange(row, 2).setValue(data.scannedAt || new Date());
    sheet.getRange(row, 3).setValue(data.kind || '');
    sheet.getRange(row, 4).setValue(data.code || '');
    sheet.getRange(row, 5).setValue(data.format || '');
    sheet.getRange(row, 6).setValue(data.text || '');

    return ContentService.createTextOutput('OK');
  } catch (err) {
    return ContentService.createTextOutput('ERR: ' + err.message);
  }
}
