const SPREADSHEET_ID = "REPLACE_WITH_YOUR_GOOGLE_SHEET_ID";
const SHEET_NAME = "game_sessions";
const HEADERS = ["user_id", "project_id", "score", "submitted_at"];
const PROJECTS_SHEET_NAME = "scratch_projects";
const PROJECT_HEADERS = ["scratch_id", "title", "description", "author", "create_time", "views", "loves"];

function doGet(e) {
  try {
    const action = e && e.parameter ? e.parameter.action || "sessions" : "sessions";
    let response;
    if (action === "sessions") {
      response = { sessions: readSessions_() };
    } else if (action === "projects") {
      response = { projects: readProjects_() };
    } else {
      throw new Error("Unsupported read action.");
    }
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

function readProjects_() {
  const sheet = getScratchProjectsSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  return sheet.getRange(2, 1, lastRow - 1, PROJECT_HEADERS.length).getValues()
    .filter(function (row) { return row[0] !== ""; })
    .map(function (row) {
      const createTime = row[4] instanceof Date ? row[4] : new Date(row[4]);
      return {
        scratch_id: String(row[0]),
        info: {
          title: String(row[1] || ""),
          description: String(row[2] || ""),
          views: Number(row[5]) || 0,
          loves: Number(row[6]) || 0
        },
        author: String(row[3] || ""),
        create_time: row[4] && Number.isFinite(createTime.getTime()) ? createTime.toISOString() : ""
      };
    });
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

function getScratchProjectsSheet_() {
  if (SPREADSHEET_ID === "REPLACE_WITH_YOUR_GOOGLE_SHEET_ID") {
    throw new Error("Set SPREADSHEET_ID in the Apps Script project.");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = spreadsheet.getSheetByName(PROJECTS_SHEET_NAME);
    if (!sheet) sheet = spreadsheet.insertSheet(PROJECTS_SHEET_NAME);

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(PROJECT_HEADERS);
    } else {
      const actualHeaders = sheet.getRange(1, 1, 1, PROJECT_HEADERS.length).getValues()[0];
      if (PROJECT_HEADERS.some(function (header, index) { return actualHeaders[index] !== header; })) {
        throw new Error("The scratch_projects sheet must start with: " + PROJECT_HEADERS.join(", "));
      }
    }
    return sheet;
  } finally {
    lock.releaseLock();
  }
}
