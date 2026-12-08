/**
 * ============================================================================
 * IEEE EMBS IIT — 60 SECONDS OF SCIENCE
 * Google Apps Script Backend (Code.gs) for Google Sheets
 * ============================================================================
 *
 * SETUP INSTRUCTIONS (4 STEPS):
 * 1. Create a new Google Sheet (Google Excel) in Google Drive.
 * 2. Open Extensions -> Apps Script, delete any starter code, and paste this
 *    entire file into Code.gs, then click Save.
 * 3. Go to Project Settings (gear icon) -> Script Properties -> Add script property:
 *      Property: ADMIN_TOKEN
 *      Value:    <choose a strong secret passcode for your IEEE EMBS IIT admins>
 *    (Run the `setupSheets` function once from the toolbar to initialize tabs.)
 * 4. Click Deploy -> New deployment -> Select type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 *    Copy the Web App URL (ends with /exec) and paste it into the Admin Portal
 *    under "Google Sheets API" to connect your live site!
 *
 * API ENDPOINTS:
 *   GET  ?action=publicConfig
 *        -> Returns public site settings (showFeaturedArchive, intakeOpen)
 *           and ONLY public fields of featured submissions (no private PII).
 *
 *   GET  ?action=listSubmissions&token=<ADMIN_TOKEN>
 *        -> Admin-authenticated. Returns all submissions with full details + settings.
 *
 *   POST (Content-Type: text/plain;charset=utf-8, JSON string body)
 *        Note: Sending JSON as text/plain avoids CORS preflight issues on Apps Script.
 *        - { action: "submit", data: { ... } }
 *        - { action: "updateSubmission", token, id, status, featured }
 *        - { action: "deleteSubmission", token, id }
 *        - { action: "updateSettings", token, settings: { showFeaturedArchive, intakeOpen } }
 * ============================================================================
 */

var SUBMISSIONS_SHEET = 'Submissions';
var SETTINGS_SHEET = 'Settings';

var SUBMISSION_HEADERS = [
  'ID',
  'Submitted At',
  'Dossier Code',
  'Track',
  'Team Name',
  'Project Name',
  'Contact Name',
  'WhatsApp',
  'Email',
  'On-Camera Speakers',
  'Instagram',
  'LinkedIn',
  'Avenue & Goal',
  'Media Collaboration',
  'Publicity Consent',
  'Status',
  'Featured',
  'Landing Page'
];

/**
 * Run once manually from the Apps Script toolbar to initialize both sheets.
 */
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var subSheet = ss.getSheetByName(SUBMISSIONS_SHEET);
  if (!subSheet) {
    subSheet = ss.insertSheet(SUBMISSIONS_SHEET);
  }
  if (subSheet.getLastRow() === 0) {
    subSheet.appendRow(SUBMISSION_HEADERS);
    subSheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setFontWeight('bold');
    subSheet.setFrozenRows(1);
    subSheet.getRange('H:H').setNumberFormat('@');
  } else if (subSheet.getLastColumn() < SUBMISSION_HEADERS.length) {
    subSheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setValues([SUBMISSION_HEADERS]).setFontWeight('bold');
  }

  var setSheet = ss.getSheetByName(SETTINGS_SHEET);
  if (!setSheet) {
    setSheet = ss.insertSheet(SETTINGS_SHEET);
  }
  if (setSheet.getLastRow() === 0) {
    setSheet.appendRow(['Key', 'Value']);
    setSheet.appendRow(['showFeaturedArchive', 'false']);
    setSheet.appendRow(['intakeOpen', 'true']);
    setSheet.getRange(1, 1, 1, 2).setFontWeight('bold');
    setSheet.setFrozenRows(1);
  }

  return { subSheet: subSheet, setSheet: setSheet };
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Neutralizes spreadsheet formula injection for untrusted user strings.
 */
function safeCell(value) {
  var str = String(value == null ? '' : value).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function isAuthorizedAdmin(providedToken) {
  var expected = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN');
  if (!expected) {
    return false;
  }
  return String(providedToken || '') === String(expected);
}

function readSettings(setSheet) {
  var settings = {
    showFeaturedArchive: false,
    intakeOpen: true
  };
  var rows = setSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0] || '').trim();
    var val = String(rows[i][1] || '').trim().toLowerCase();
    if (key === 'showFeaturedArchive') {
      settings.showFeaturedArchive = val === 'true';
    } else if (key === 'intakeOpen') {
      settings.intakeOpen = val !== 'false';
    }
  }
  return settings;
}

function writeSettings(setSheet, nextSettings) {
  var rows = setSheet.getDataRange().getValues();
  var updatedKeys = {};
  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0] || '').trim();
    if (key === 'showFeaturedArchive' && typeof nextSettings.showFeaturedArchive === 'boolean') {
      setSheet.getRange(i + 1, 2).setValue(String(nextSettings.showFeaturedArchive));
      updatedKeys[key] = true;
    } else if (key === 'intakeOpen' && typeof nextSettings.intakeOpen === 'boolean') {
      setSheet.getRange(i + 1, 2).setValue(String(nextSettings.intakeOpen));
      updatedKeys[key] = true;
    }
  }
  if (!updatedKeys.showFeaturedArchive && typeof nextSettings.showFeaturedArchive === 'boolean') {
    setSheet.appendRow(['showFeaturedArchive', String(nextSettings.showFeaturedArchive)]);
  }
  if (!updatedKeys.intakeOpen && typeof nextSettings.intakeOpen === 'boolean') {
    setSheet.appendRow(['intakeOpen', String(nextSettings.intakeOpen)]);
  }
  return readSettings(setSheet);
}

function rowToSubmission(row) {
  var submitted = row[1] instanceof Date ? row[1].toISOString() : String(row[1] || '');
  return {
    id: String(row[0] || ''),
    submittedAt: submitted,
    dossierCode: String(row[2] || ''),
    track: String(row[3] || ''),
    teamName: String(row[4] || ''),
    projectName: String(row[5] || ''),
    contactName: String(row[6] || ''),
    contactWhatsapp: String(row[7] || ''),
    contactEmail: String(row[8] || ''),
    speakers: String(row[9] || ''),
    instagram: String(row[10] || ''),
    linkedin: String(row[11] || ''),
    avenueGoal: String(row[12] || ''),
    collaboration: String(row[13] || ''),
    consent: String(row[14]).toLowerCase() === 'true',
    status: String(row[15] || 'Pending'),
    featured: String(row[16]).toLowerCase() === 'true',
    landingPage: String(row[17] || '')
  };
}

function readAllSubmissions(subSheet) {
  var rows = subSheet.getDataRange().getValues();
  var items = [];
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][0]) continue;
    items.push(rowToSubmission(rows[i]));
  }
  return items;
}

function nextDossierCode(track, existing) {
  var count = 0;
  for (var i = 0; i < existing.length; i++) {
    if (existing[i].track === track) {
      count++;
    }
  }
  return track + '-' + ('000' + (count + 1)).slice(-3);
}

/**
 * HTTP GET handler:
 * - ?action=publicConfig
 * - ?action=listSubmissions&token=<ADMIN_TOKEN>
 */
function doGet(e) {
  try {
    var sheets = setupSheets();
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'publicConfig';

    if (action === 'publicConfig') {
      var settings = readSettings(sheets.setSheet);
      var featured = [];
      if (settings.showFeaturedArchive) {
        var all = readAllSubmissions(sheets.subSheet);
        featured = all
          .filter(function (item) { return item.featured; })
          .map(function (item) {
            // Public projection only — never expose private contact email/WhatsApp
            return {
              id: item.id,
              dossierCode: item.dossierCode,
              track: item.track,
              teamName: item.teamName,
              projectName: item.projectName,
              landingPage: item.landingPage,
              speakers: item.speakers,
              avenueGoal: item.avenueGoal,
              collaboration: item.collaboration,
              instagram: item.instagram,
              linkedin: item.linkedin,
              status: item.status,
              featured: true
            };
          });
      }
      return jsonResponse({ ok: true, settings: settings, featured: featured });
    }

    if (action === 'listSubmissions') {
      var token = e && e.parameter ? e.parameter.token : '';
      if (!isAuthorizedAdmin(token)) {
        return jsonResponse({ ok: false, error: 'Unauthorized admin token.' });
      }
      return jsonResponse({
        ok: true,
        settings: readSettings(sheets.setSheet),
        submissions: readAllSubmissions(sheets.subSheet)
      });
    }

    return jsonResponse({ ok: false, error: 'Unknown GET action.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

/**
 * HTTP POST handler:
 * - { action: "submit", data: { ... } }
 * - { action: "updateSubmission", token, id, status, featured }
 * - { action: "deleteSubmission", token, id }
 * - { action: "updateSettings", token, settings: { showFeaturedArchive, intakeOpen } }
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var sheets = setupSheets();
    var body = JSON.parse(e.postData && e.postData.contents ? e.postData.contents : '{}');
    var action = String(body.action || 'submit');

    if (action === 'submit') {
      var settings = readSettings(sheets.setSheet);
      if (!settings.intakeOpen) {
        return jsonResponse({ ok: false, error: 'Project intake is currently closed.' });
      }

      var data = body.data || {};
      var track = String(data.track || '').trim();
      if (track !== 'ATP' && track !== 'DSGP') {
        return jsonResponse({ ok: false, error: 'Track must be ATP or DSGP.' });
      }
      if (!data.teamName || !data.projectName || !data.landingPage || !data.contactName || !data.contactEmail || !data.contactWhatsapp || !data.speakers || !data.avenueGoal || !data.collaboration || !data.consent) {
        return jsonResponse({ ok: false, error: 'Missing one or more required fields.' });
      }

      var existing = readAllSubmissions(sheets.subSheet);
      var id = 'sub-' + new Date().getTime() + '-' + Math.floor(Math.random() * 1000);
      var submittedAt = new Date().toISOString();
      var dossierCode = nextDossierCode(track, existing);

      var newRow = [
        id,
        submittedAt,
        dossierCode,
        track,
        safeCell(data.teamName),
        safeCell(data.projectName),
        safeCell(data.contactName),
        safeCell(data.contactWhatsapp),
        safeCell(data.contactEmail),
        safeCell(data.speakers),
        safeCell(data.instagram || ''),
        safeCell(data.linkedin || ''),
        safeCell(data.avenueGoal),
        safeCell(data.collaboration),
        'true',
        'Pending',
        'false',
        safeCell(data.landingPage)
      ];

      sheets.subSheet.appendRow(newRow);
      return jsonResponse({
        ok: true,
        submission: rowToSubmission(newRow)
      });
    }

    // All actions below require valid ADMIN_TOKEN
    if (!isAuthorizedAdmin(body.token)) {
      return jsonResponse({ ok: false, error: 'Unauthorized admin token.' });
    }

    if (action === 'updateSettings') {
      var saved = writeSettings(sheets.setSheet, body.settings || {});
      return jsonResponse({ ok: true, settings: saved });
    }

    if (action === 'updateSubmission') {
      var targetId = String(body.id || '');
      var rows = sheets.subSheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === targetId) {
          if (body.status) {
            sheets.subSheet.getRange(i + 1, 16).setValue(safeCell(body.status));
          }
          if (typeof body.featured === 'boolean') {
            sheets.subSheet.getRange(i + 1, 17).setValue(String(body.featured));
          }
          var updatedRow = sheets.subSheet.getRange(i + 1, 1, 1, SUBMISSION_HEADERS.length).getValues()[0];
          return jsonResponse({ ok: true, submission: rowToSubmission(updatedRow) });
        }
      }
      return jsonResponse({ ok: false, error: 'Submission not found.' });
    }

    if (action === 'deleteSubmission') {
      var delId = String(body.id || '');
      var allRows = sheets.subSheet.getDataRange().getValues();
      for (var j = 1; j < allRows.length; j++) {
        if (String(allRows[j][0]) === delId) {
          sheets.subSheet.deleteRow(j + 1);
          return jsonResponse({ ok: true, deletedId: delId });
        }
      }
      return jsonResponse({ ok: false, error: 'Submission not found.' });
    }

    return jsonResponse({ ok: false, error: 'Unknown POST action.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
