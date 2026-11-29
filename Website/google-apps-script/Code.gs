const SPREADSHEET_ID = "REPLACE_WITH_YOUR_GOOGLE_SHEET_ID";
const SHEET_NAME = "game_sessions";
const HEADERS = ["user_id", "project_id", "score", "submitted_at"];

function doGet(e) {
  try {
    const sessions = readSessions_();
    const response = { sessions: sessions };
    const callback = e && e.parameter ? e.parameter.callback : "";

    if (callback) {
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(callback)) {
        throw new Error("Invalid callback.");
      }
      return ContentService
        .createTextOutput(callback + "(" + JSON.stringify(response) + ");")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    return ContentService
      .createTextOutput(JSON.stringify(response))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    const callback = e && e.parameter ? e.parameter.callback : "";
    const response = { error: error.message || "Unable to read game sessions." };
    if (callback && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(callback)) {
      return ContentService
        .createTextOutput(callback + "(" + JSON.stringify(response) + ");")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return ContentService
      .createTextOutput(JSON.stringify(response))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  const requestId = e && e.parameter ? String(e.parameter.requestId || "") : "";
  let response;

  try {
    const payloadText = e && e.parameter ? e.parameter.payload : "";
    const payload = JSON.parse(payloadText || "{}");
    const userId = String(payload.user_id || "");
    const projectId = String(payload.project_id || "");
    const score = Number(payload.score);
    const submittedAt = new Date(payload.submitted_at);

    if (!/^\d+$/.test(userId) || !/^\d+$/.test(projectId)) {
      throw new Error("A valid Scratch user ID and project ID are required.");
    }
    if (!Number.isFinite(score) || score < 0) {
      throw new Error("Score must be a non-negative number.");
    }
    if (!payload.submitted_at || !Number.isFinite(submittedAt.getTime())) {
      throw new Error("A valid submission time is required.");
    }

    const sheet = getSessionsSheet_();
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet.appendRow([userId, projectId, score, submittedAt]);
    } finally {
      lock.releaseLock();
    }
    response = { type: "scratcharena-submit-result", requestId: requestId, ok: true };
  } catch (error) {
    response = {
      type: "scratcharena-submit-result",
      requestId: requestId,
      ok: false,
      error: error.message || "Unable to save the game session."
    };
  }

  const message = JSON.stringify(response).replace(/</g, "\\u003c");
  return HtmlService
    .createHtmlOutput("<!doctype html><script>window.parent.postMessage(" + message + ", '*');</script>")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function readSessions_() {
  const sheet = getSessionsSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  return sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues()
    .map(function (row, index) { return { row: row, rowNumber: index + 2 }; })
    .filter(function (item) { return item.row[0] !== "" && item.row[1] !== ""; })
    .map(function (item) {
      const row = item.row;
      const submittedAt = row[3] instanceof Date ? row[3] : new Date(row[3]);
      return {
        id: String(item.rowNumber),
        user_id: String(row[0]),
        project_id: String(row[1]),
        score: Number(row[2]),
        submitted_at: Number.isFinite(submittedAt.getTime()) ? submittedAt.toISOString() : ""
      };
    })
    .reverse();
}

function getSessionsSheet_() {
  if (SPREADSHEET_ID === "REPLACE_WITH_YOUR_GOOGLE_SHEET_ID") {
    throw new Error("Set SPREADSHEET_ID in the Apps Script project.");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = spreadsheet.getSheetByName(SHEET_NAME);
    if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
    } else {
      const actualHeaders = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
      if (HEADERS.some(function (header, index) { return actualHeaders[index] !== header; })) {
        throw new Error("The game_sessions sheet must start with: " + HEADERS.join(", "));
      }
    }
    return sheet;
  } finally {
    lock.releaseLock();
  }
}
