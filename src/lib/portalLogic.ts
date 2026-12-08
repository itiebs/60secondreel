export type ProjectTrack = 'ATP' | 'DSGP';
export type CollaborationOption = 'Yes, Collaborate' | 'No, Feature Only';
export type SubmissionStatus = 'Pending' | 'Shortlisted' | 'Filmed' | 'Published';

export interface SubmissionFormInput {
  track: string;
  teamName: string;
  projectName: string;
  landingPage: string;
  contactName: string;
  contactWhatsapp: string;
  contactEmail: string;
  speakers: string;
  instagram: string;
  linkedin: string;
  avenueGoal: string;
  collaboration: string;
  consent: boolean;
}

export interface ProjectSubmission {
  id: string;
  submittedAt: string;
  dossierCode: string;
  track: ProjectTrack;
  teamName: string;
  projectName: string;
  landingPage: string;
  contactName: string;
  contactWhatsapp: string;
  contactEmail: string;
  speakers: string;
  instagram: string;
  linkedin: string;
  avenueGoal: string;
  collaboration: CollaborationOption;
  consent: boolean;
  status: SubmissionStatus;
  featured: boolean;
}

export interface SiteSettings {
  showFeaturedArchive: boolean;
  intakeOpen: boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof SubmissionFormInput, string>>;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  // Hidden by default until teams register and admins publish featured reels
  showFeaturedArchive: false,
  intakeOpen: true,
};

export function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function validateSubmission(data: SubmissionFormInput): ValidationResult {
  const errors: Partial<Record<keyof SubmissionFormInput, string>> = {};

  if (data.track !== 'ATP' && data.track !== 'DSGP') {
    errors.track = 'Please select either ATP or DSGP.';
  }

  if (!data.teamName.trim()) {
    errors.teamName = 'Enter your team name.';
  }

  if (!data.projectName.trim()) {
    errors.projectName = 'Enter your project title.';
  }

  if (!data.landingPage.trim() || !sanitizeExternalUrl(data.landingPage)) {
    errors.landingPage = 'Enter a valid project landing page URL (e.g. https://...).';
  }

  if (!data.contactName.trim()) {
    errors.contactName = 'Enter the primary contact name.';
  }

  const digits = data.contactWhatsapp.replace(/\D/g, '');
  if (!data.contactWhatsapp.trim() || digits.length < 7 || digits.length > 15) {
    errors.contactWhatsapp = 'Enter a valid WhatsApp number.';
  }

  const email = data.contactEmail.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.contactEmail = 'Enter a valid email address.';
  }

  if (!data.speakers.trim()) {
    errors.speakers = 'List the on-camera speaker(s).';
  }

  if (data.instagram.trim() && !sanitizeExternalUrl(data.instagram)) {
    errors.instagram = 'Enter a valid Instagram URL or leave blank.';
  }

  if (data.linkedin.trim() && !sanitizeExternalUrl(data.linkedin)) {
    errors.linkedin = 'Enter a valid LinkedIn URL or leave blank.';
  }

  if (data.avenueGoal.trim().length < 15) {
    errors.avenueGoal = 'Share a brief summary of your avenue and goal (min. 15 characters).';
  }

  if (
    data.collaboration !== 'Yes, Collaborate' &&
    data.collaboration !== 'No, Feature Only'
  ) {
    errors.collaboration = 'Select your media collaboration preference.';
  }

  if (!data.consent) {
    errors.consent = 'Advertising and publicity consent is required to register.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateDossierCode(
  track: ProjectTrack,
  existing: Array<Pick<ProjectSubmission, 'track'>>,
): string {
  const count = existing.filter((item) => item.track === track).length;
  return `${track}-${String(count + 1).padStart(3, '0')}`;
}

export function createSubmissionRecord(
  data: SubmissionFormInput,
  existing: ProjectSubmission[],
  now: Date = new Date(),
): ProjectSubmission {
  const track = data.track as ProjectTrack;
  const dossierCode = generateDossierCode(track, existing);
  return {
    id: `sub-${now.getTime()}-${Math.floor(Math.random() * 10000)}`,
    submittedAt: now.toISOString(),
    dossierCode,
    track,
    teamName: data.teamName.trim(),
    projectName: data.projectName.trim(),
    landingPage: sanitizeExternalUrl(data.landingPage) ?? data.landingPage.trim(),
    contactName: data.contactName.trim(),
    contactWhatsapp: data.contactWhatsapp.trim(),
    contactEmail: data.contactEmail.trim(),
    speakers: data.speakers.trim(),
    instagram: sanitizeExternalUrl(data.instagram) ?? '',
    linkedin: sanitizeExternalUrl(data.linkedin) ?? '',
    avenueGoal: data.avenueGoal.trim(),
    collaboration: data.collaboration as CollaborationOption,
    consent: Boolean(data.consent),
    status: 'Pending',
    featured: false,
  };
}

export interface SubmissionFilterCriteria {
  query: string;
  track: 'ALL' | ProjectTrack;
  status: 'ALL' | SubmissionStatus;
}

export function filterSubmissions(
  submissions: ProjectSubmission[],
  criteria: SubmissionFilterCriteria,
): ProjectSubmission[] {
  const q = criteria.query.trim().toLowerCase();
  return submissions.filter((item) => {
    if (criteria.track !== 'ALL' && item.track !== criteria.track) {
      return false;
    }
    if (criteria.status !== 'ALL' && item.status !== criteria.status) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.dossierCode,
      item.teamName,
      item.projectName,
      item.landingPage,
      item.contactName,
      item.contactEmail,
      item.speakers,
      item.avenueGoal,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

function escapeCsvCell(value: string | boolean): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function serializeSubmissionsToCsv(submissions: ProjectSubmission[]): string {
  const headers = [
    'Dossier Code',
    'Submitted At',
    'Track',
    'Team Name',
    'Project Name',
    'Landing Page',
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
  ];

  const rows = submissions.map((s) =>
    [
      s.dossierCode,
      s.submittedAt,
      s.track,
      s.teamName,
      s.projectName,
      s.landingPage,
      s.contactName,
      s.contactWhatsapp,
      s.contactEmail,
      s.speakers,
      s.instagram,
      s.linkedin,
      s.avenueGoal,
      s.collaboration,
      s.consent ? 'Yes' : 'No',
      s.status,
      s.featured ? 'Yes' : 'No',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

const ADMIN_PASS_DIGEST =
  '517f30e8a611fd07cfe16d9765473812238fdb363375303916fc2ae72e87d559';

function fallbackSha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const bitLen = bytes.length * 8;
  const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  const W = new Uint32Array(64);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, W[i - 15]) ^ rotr(18, W[i - 15]) ^ (W[i - 15] >>> 3);
      const s1 = rotr(17, W[i - 2]) ^ rotr(19, W[i - 2]) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map((x) => x.toString(16).padStart(8, '0')).join('');
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return fallbackSha256Hex(input);
}

export async function verifyAdminPassword(
  candidate: string,
  expectedOverride?: string,
): Promise<boolean> {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  const envPass =
    expectedOverride ??
    (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as {env?: Record<string, string | undefined>}).env
      ?.VITE_ADMIN_PASSWORD) ??
    undefined;
  if (envPass && envPass.trim()) {
    return trimmed === envPass.trim();
  }
  const digest = await sha256Hex(`embs-iit-salt::${trimmed}`);
  return digest === ADMIN_PASS_DIGEST;
}

export const APPS_SCRIPT_CODE_GS = `/**
 * IEEE EMBS IIT — 60 SECONDS OF SCIENCE
 * Google Apps Script (Code.gs) for Google Sheets API Endpoints
 *
 * SETUP:
 * 1. Create a Google Sheet -> Extensions -> Apps Script -> Paste this into Code.gs.
 * 2. Project Settings -> Script Properties -> Add:
 *      ADMIN_TOKEN = <your secret admin passcode>
 * 3. Run setupSheets() once from the toolbar.
 * 4. Deploy -> New deployment -> Web app (Execute as: Me | Access: Anyone).
 *    Paste the /exec URL into the Admin Portal -> Google Sheets API tab.
 */

var SUBMISSIONS_SHEET = 'Submissions';
var SETTINGS_SHEET = 'Settings';

var SUBMISSION_HEADERS = [
  'ID', 'Submitted At', 'Dossier Code', 'Track', 'Team Name', 'Project Name',
  'Contact Name', 'WhatsApp', 'Email', 'On-Camera Speakers', 'Instagram',
  'LinkedIn', 'Avenue & Goal', 'Media Collaboration', 'Publicity Consent',
  'Status', 'Featured', 'Landing Page'
];

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var subSheet = ss.getSheetByName(SUBMISSIONS_SHEET) || ss.insertSheet(SUBMISSIONS_SHEET);
  if (subSheet.getLastRow() === 0) {
    subSheet.appendRow(SUBMISSION_HEADERS);
    subSheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setFontWeight('bold');
    subSheet.setFrozenRows(1);
    subSheet.getRange('H:H').setNumberFormat('@');
  } else if (subSheet.getLastColumn() < SUBMISSION_HEADERS.length) {
    subSheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setValues([SUBMISSION_HEADERS]).setFontWeight('bold');
  }
  var setSheet = ss.getSheetByName(SETTINGS_SHEET) || ss.insertSheet(SETTINGS_SHEET);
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
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function safeCell(value) {
  var str = String(value == null ? '' : value).trim();
  return /^[=+\\-@\\t\\r]/.test(str) ? "'" + str : str;
}

function isAuthorizedAdmin(providedToken) {
  var expected = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN');
  return Boolean(expected) && String(providedToken || '') === String(expected);
}

function readSettings(setSheet) {
  var settings = { showFeaturedArchive: false, intakeOpen: true };
  var rows = setSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0] || '').trim();
    var val = String(rows[i][1] || '').trim().toLowerCase();
    if (key === 'showFeaturedArchive') settings.showFeaturedArchive = val === 'true';
    if (key === 'intakeOpen') settings.intakeOpen = val !== 'false';
  }
  return settings;
}

function writeSettings(setSheet, nextSettings) {
  var rows = setSheet.getDataRange().getValues();
  var updated = {};
  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0] || '').trim();
    if (key === 'showFeaturedArchive' && typeof nextSettings.showFeaturedArchive === 'boolean') {
      setSheet.getRange(i + 1, 2).setValue(String(nextSettings.showFeaturedArchive));
      updated[key] = true;
    } else if (key === 'intakeOpen' && typeof nextSettings.intakeOpen === 'boolean') {
      setSheet.getRange(i + 1, 2).setValue(String(nextSettings.intakeOpen));
      updated[key] = true;
    }
  }
  if (!updated.showFeaturedArchive && typeof nextSettings.showFeaturedArchive === 'boolean') {
    setSheet.appendRow(['showFeaturedArchive', String(nextSettings.showFeaturedArchive)]);
  }
  if (!updated.intakeOpen && typeof nextSettings.intakeOpen === 'boolean') {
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
    if (rows[i][0]) items.push(rowToSubmission(rows[i]));
  }
  return items;
}

function nextDossierCode(track, existing) {
  var count = existing.filter(function (x) { return x.track === track; }).length;
  return track + '-' + ('000' + (count + 1)).slice(-3);
}

function doGet(e) {
  try {
    var sheets = setupSheets();
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'publicConfig';

    if (action === 'publicConfig') {
      var settings = readSettings(sheets.setSheet);
      var featured = settings.showFeaturedArchive
        ? readAllSubmissions(sheets.subSheet)
            .filter(function (item) { return item.featured; })
            .map(function (item) {
              return {
                id: item.id, dossierCode: item.dossierCode, track: item.track,
                teamName: item.teamName, projectName: item.projectName,
                landingPage: item.landingPage, speakers: item.speakers,
                avenueGoal: item.avenueGoal, collaboration: item.collaboration,
                instagram: item.instagram, linkedin: item.linkedin,
                status: item.status, featured: true
              };
            })
        : [];
      return jsonResponse({ ok: true, settings: settings, featured: featured });
    }

    if (action === 'listSubmissions') {
      if (!isAuthorizedAdmin(e && e.parameter ? e.parameter.token : '')) {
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
      if (!data.teamName || !data.projectName || !data.landingPage || !data.contactName || !data.contactEmail ||
          !data.contactWhatsapp || !data.speakers || !data.avenueGoal || !data.collaboration || !data.consent) {
        return jsonResponse({ ok: false, error: 'Missing required fields.' });
      }

      var existing = readAllSubmissions(sheets.subSheet);
      var row = [
        'sub-' + new Date().getTime() + '-' + Math.floor(Math.random() * 1000),
        new Date().toISOString(),
        nextDossierCode(track, existing),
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
      sheets.subSheet.appendRow(row);
      return jsonResponse({ ok: true, submission: rowToSubmission(row) });
    }

    if (!isAuthorizedAdmin(body.token)) {
      return jsonResponse({ ok: false, error: 'Unauthorized admin token.' });
    }

    if (action === 'updateSettings') {
      return jsonResponse({ ok: true, settings: writeSettings(sheets.setSheet, body.settings || {}) });
    }

    if (action === 'updateSubmission') {
      var rows = sheets.subSheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(body.id || '')) {
          if (body.status) sheets.subSheet.getRange(i + 1, 16).setValue(safeCell(body.status));
          if (typeof body.featured === 'boolean') sheets.subSheet.getRange(i + 1, 17).setValue(String(body.featured));
          var updated = sheets.subSheet.getRange(i + 1, 1, 1, SUBMISSION_HEADERS.length).getValues()[0];
          return jsonResponse({ ok: true, submission: rowToSubmission(updated) });
        }
      }
      return jsonResponse({ ok: false, error: 'Submission not found.' });
    }

    if (action === 'deleteSubmission') {
      var allRows = sheets.subSheet.getDataRange().getValues();
      for (var j = 1; j < allRows.length; j++) {
        if (String(allRows[j][0]) === String(body.id || '')) {
          sheets.subSheet.deleteRow(j + 1);
          return jsonResponse({ ok: true, deletedId: String(body.id) });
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
}`;
