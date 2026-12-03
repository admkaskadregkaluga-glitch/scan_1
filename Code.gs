const SHEET_NAME = 'Лист1';
const SECRET = 'мой-секрет-123'; // тот же ключ, что на странице

function doGet() {
  return ContentService.createTextOutput('Сканер работает');
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) throw new Error('Неверный ключ');

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const row = sheet.getLastRow() + 1;

    // B — время скана (с телефона), C — тип, D — код, E — формат, F — текст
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
