import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSubmissionRecord,
  DEFAULT_SITE_SETTINGS,
  filterSubmissions,
  sanitizeExternalUrl,
  serializeSubmissionsToCsv,
  validateSubmission,
  verifyAdminPassword,
  type SubmissionFormInput,
} from './portalLogic';

const VALID_INPUT: SubmissionFormInput = {
  track: 'ATP',
  teamName: 'PulseGrid IIT',
  projectName: 'NeuroStride Gait Sensor',
  landingPage: 'pulsegrid.vercel.app',
  contactName: 'Kavi Perera',
  contactWhatsapp: '+94 77 555 0199',
  contactEmail: 'kavi@iit.ac.lk',
  speakers: 'Kavi Perera, Nethmi Silva',
  instagram: 'https://instagram.com/pulsegrid_iit',
  linkedin: 'linkedin.com/in/pulsegrid',
  avenueGoal:
    'Wearable biomechanical insole sensor for post-stroke gait asymmetry screening in physiotherapy clinics.',
  collaboration: 'Yes, Collaborate',
  consent: true,
};

test('DEFAULT_SITE_SETTINGS hides Featured Archive by default', () => {
  assert.equal(DEFAULT_SITE_SETTINGS.showFeaturedArchive, false);
  assert.equal(DEFAULT_SITE_SETTINGS.intakeOpen, true);
});

test('sanitizeExternalUrl blocks dangerous schemes and normalizes https links', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<h1>x</h1>'), null);
  assert.equal(sanitizeExternalUrl('not-a-domain'), null);
  assert.equal(
    sanitizeExternalUrl('instagram.com/ieeeembsiit'),
    'https://instagram.com/ieeeembsiit',
  );
  assert.equal(
    sanitizeExternalUrl('https://linkedin.com/company/embs-iit'),
    'https://linkedin.com/company/embs-iit',
  );
});

test('validateSubmission catches all empty required fields and accepts valid input', () => {
  const emptyResult = validateSubmission({
    track: '',
    teamName: '',
    projectName: '',
    landingPage: '',
    contactName: '',
    contactWhatsapp: '',
    contactEmail: '',
    speakers: '',
    instagram: '',
    linkedin: '',
    avenueGoal: '',
    collaboration: '',
    consent: false,
  });

  assert.equal(emptyResult.valid, false);
  for (const key of [
    'track',
    'teamName',
    'projectName',
    'landingPage',
    'contactName',
    'contactWhatsapp',
    'contactEmail',
    'speakers',
    'avenueGoal',
    'collaboration',
    'consent',
  ] as const) {
    assert.ok(emptyResult.errors[key], `Missing expected error for ${key}`);
  }

  const goodResult = validateSubmission(VALID_INPUT);
  assert.equal(goodResult.valid, true);
  assert.equal(Object.keys(goodResult.errors).length, 0);
});

test('createSubmissionRecord generates sequential dossier codes and defaults to Pending / not featured', () => {
  const first = createSubmissionRecord(VALID_INPUT, [], new Date('2026-11-30T08:00:00.000Z'));
  assert.equal(first.dossierCode, 'ATP-001');
  assert.equal(first.status, 'Pending');
  assert.equal(first.featured, false);
  assert.equal(first.landingPage, 'https://pulsegrid.vercel.app/');
  assert.equal(first.linkedin, 'https://linkedin.com/in/pulsegrid');

  const second = createSubmissionRecord(
    {...VALID_INPUT, track: 'DSGP', projectName: 'RetinaScan Lite'},
    [first],
    new Date('2026-11-30T08:05:00.000Z'),
  );
  assert.equal(second.dossierCode, 'DSGP-001');
});

test('filterSubmissions filters accurately by search query, track, and status', () => {
  const s1 = createSubmissionRecord(VALID_INPUT, [], new Date('2026-11-30T08:00:00.000Z'));
  const s2 = {
    ...createSubmissionRecord(
      {...VALID_INPUT, track: 'DSGP', teamName: 'VocaMed', projectName: 'SpiroVoice'},
      [s1],
      new Date('2026-11-30T08:10:00.000Z'),
    ),
    status: 'Shortlisted' as const,
  };

  assert.equal(filterSubmissions([s1, s2], {query: '', track: 'ALL', status: 'ALL'}).length, 2);
  assert.equal(filterSubmissions([s1, s2], {query: '', track: 'DSGP', status: 'ALL'}).length, 1);
  assert.equal(
    filterSubmissions([s1, s2], {query: 'spiro', track: 'ALL', status: 'Shortlisted'}).length,
    1,
  );
  assert.equal(
    filterSubmissions([s1, s2], {query: 'spiro', track: 'ATP', status: 'ALL'}).length,
    0,
  );
});

test('serializeSubmissionsToCsv escapes quotes and neutralizes spreadsheet formula injection', () => {
  const record = createSubmissionRecord(
    {
      ...VALID_INPUT,
      teamName: '=HYPERLINK("http://evil.example")',
      avenueGoal: 'Detects "arrhythmia", pauses, and logs clean telemetry.',
    },
    [],
    new Date('2026-11-30T08:00:00.000Z'),
  );

  const csv = serializeSubmissionsToCsv([record]);
  assert.ok(csv.includes('Dossier Code,Submitted At,Track'));
  assert.ok(csv.includes("'=HYPERLINK(\"\"http://evil.example\"\")"));
  assert.ok(csv.includes('"Detects ""arrhythmia"", pauses, and logs clean telemetry."'));
});

test('verifyAdminPassword validates against override/env and rejects wrong or empty input', async () => {
  assert.equal(await verifyAdminPassword('sample-pass', 'sample-pass'), true);
  assert.equal(await verifyAdminPassword('wrong-pass', 'sample-pass'), false);
  assert.equal(await verifyAdminPassword(''), false);
});
