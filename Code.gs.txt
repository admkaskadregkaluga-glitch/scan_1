const SHEET_NAME = 'Ћист1';
const SECRET = 'мой-секрет-123'; // тот же ключ, что на странице

function doGet() {
  return ContentService.createTextOutput('—канер работает');
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) throw new Error('Ќеверный ключ');

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const row = sheet.getLastRow() + 1;

    // B Ч врем€ скана (с телефона), C Ч тип, D Ч код, E Ч формат, F Ч текст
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
