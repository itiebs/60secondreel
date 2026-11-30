import {useState, type FormEvent} from 'react';
import {motion} from 'motion/react';
import {
  Search,
  Download,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  Star,
  ExternalLink,
  Code2,
  LayoutDashboard,
  Lock,
  Eye,
  EyeOff,
  FileSpreadsheet,
} from 'lucide-react';
import {
  APPS_SCRIPT_CODE_GS,
  filterSubmissions,
  sanitizeExternalUrl,
  serializeSubmissionsToCsv,
  sha256Hex,
  type ProjectSubmission,
  type ProjectTrack,
  type SiteSettings,
  type SubmissionStatus,
} from '../lib/portalLogic';
import {isValidAppsScriptUrl} from '../lib/appsScriptClient';

interface AdminPortalProps {
  submissions: ProjectSubmission[];
  settings: SiteSettings;
  scriptUrl: string;
  adminToken: string;
  syncStatus: string;
  isSyncing: boolean;
  onUpdateSettings: (next: SiteSettings) => Promise<void>;
  onUpdateSubmission: (
    id: string,
    patch: {status?: SubmissionStatus; featured?: boolean},
  ) => Promise<void>;
  onDeleteSubmission: (id: string) => Promise<void>;
  onConnectSheets: (url: string, token: string) => Promise<void>;
  onRefreshFromSheets: () => Promise<void>;
}

const ADMIN_HASH_STORAGE_KEY = 'embs_60s_admin_pass_hash_v1';
const STATUS_OPTIONS: SubmissionStatus[] = ['Pending', 'Shortlisted', 'Filmed', 'Published'];

export function AdminPortal({
  submissions,
  settings,
  scriptUrl,
  adminToken,
  syncStatus,
  isSyncing,
  onUpdateSettings,
  onUpdateSubmission,
  onDeleteSubmission,
  onConnectSheets,
  onRefreshFromSheets,
}: AdminPortalProps) {
  const [storedHash, setStoredHash] = useState<string>(() => {
    try {
      return localStorage.getItem(ADMIN_HASH_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [unlocked, setUnlocked] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<'submissions' | 'sheets'>('submissions');
  const [query, setQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState<'ALL' | ProjectTrack>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SubmissionStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(
    submissions[0]?.id ?? null,
  );

  const [urlDraft, setUrlDraft] = useState(scriptUrl);
  const [tokenDraft, setTokenDraft] = useState(adminToken);
  const [connectError, setConnectError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  const filtered = filterSubmissions(submissions, {
    query,
    track: trackFilter,
    status: statusFilter,
  });

  const selectedSubmission =
    submissions.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  async function handleClaimPasscode(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (passcodeInput.trim().length < 6) {
      setAuthError('Choose a passcode of at least 6 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscodeInput) {
      setAuthError('Passcodes do not match.');
      return;
    }
    const hash = await sha256Hex(`embs-iit-salt::${passcodeInput}`);
    try {
      localStorage.setItem(ADMIN_HASH_STORAGE_KEY, hash);
    } catch {
      // Ignore restricted storage contexts
    }
    setStoredHash(hash);
    setPasscodeInput('');
    setConfirmPasscodeInput('');
    setUnlocked(true);
  }

  async function handleUnlockPasscode(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    const hash = await sha256Hex(`embs-iit-salt::${passcodeInput}`);
    if (hash !== storedHash) {
      setAuthError('Incorrect admin passcode.');
      return;
    }
    setPasscodeInput('');
    setUnlocked(true);
  }

  function handleExportCsv() {
    const csv = serializeSubmissionsToCsv(filtered);
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ieee-embs-iit-60s-submissions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyCodeGs() {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE_GS);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleDownloadCodeGs() {
    const blob = new Blob([APPS_SCRIPT_CODE_GS], {type: 'text/plain;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Code.gs';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyValue(label: string, val: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  async function handleConnectSubmit(e: FormEvent) {
    e.preventDefault();
    setConnectError('');
    if (urlDraft.trim() && !isValidAppsScriptUrl(urlDraft)) {
      setConnectError(
        'Enter a valid Google Apps Script Web App URL starting with https://script.google.com/',
      );
      return;
    }
    try {
      await onConnectSheets(urlDraft.trim(), tokenDraft.trim());
    } catch (err) {
      setConnectError(
        err instanceof Error ? err.message : 'Failed to connect to Apps Script endpoint.',
      );
    }
  }

  if (!unlocked) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-lg items-center px-5 py-12">
        <motion.div
          initial={{opacity: 0, y: 18}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: [0.22, 1, 0.36, 1]}}
          className="sunny-glass-card w-full rounded-[40px] p-8 sm:p-10"
        >
          <div className="mb-5 flex h-13 w-13 items-center justify-center rounded-[18px] bg-[#FFB800] text-[#1A1200] shadow-sm">
            <Lock className="h-5.5 w-5.5 stroke-[2.4]" aria-hidden="true" />
          </div>

          {!storedHash ? (
            <>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#B57A00]">
                First-Run Chapter Setup
              </p>
              <h1 className="mt-1 text-[26px] font-black text-[#1A1200]">
                Set Your Admin Passcode
              </h1>
              <p className="mt-2 text-[14.5px] font-medium leading-relaxed text-[#1A1200]/65">
                Create a passcode to protect the IEEE EMBS IIT Admin Portal on this device.
                When connected to Google Sheets, your script also verifies its own
                server-side <code className="font-mono font-bold text-[#1A1200]">ADMIN_TOKEN</code>.
              </p>

              <form onSubmit={handleClaimPasscode} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="admin-claim-pass"
                    className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#1A1200]/75"
                  >
                    New Admin Passcode
                  </label>
                  <input
                    id="admin-claim-pass"
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="sunny-input w-full rounded-[19px] px-4 py-3 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-claim-confirm"
                    className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#1A1200]/75"
                  >
                    Confirm Passcode
                  </label>
                  <input
                    id="admin-claim-confirm"
                    type="password"
                    value={confirmPasscodeInput}
                    onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="sunny-input w-full rounded-[19px] px-4 py-3 text-sm font-semibold"
                  />
                </div>
                {authError && (
                  <p role="alert" className="text-xs font-bold text-red-700">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-[19px] bg-[#1A1200] px-5 py-3 text-sm font-extrabold text-[#FFFBF1] transition-colors hover:bg-[#FFB800] hover:text-[#1A1200] cursor-pointer"
                >
                  Save Passcode &amp; Open Admin
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#B57A00]">
                IEEE EMBS IIT Committee Access
              </p>
              <h1 className="mt-1 text-[26px] font-black text-[#1A1200]">
                Unlock Admin Portal
              </h1>
              <p className="mt-2 text-[14.5px] font-medium text-[#1A1200]/65">
                Enter your chapter admin passcode to inspect submissions, toggle public
                Featured Archive visibility, and manage your Google Sheet backend.
              </p>

              <form onSubmit={handleUnlockPasscode} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="admin-unlock-pass"
                    className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#1A1200]/75"
                  >
                    Admin Passcode
                  </label>
                  <input
                    id="admin-unlock-pass"
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter passcode"
                    className="sunny-input w-full rounded-[19px] px-4 py-3 text-sm font-semibold"
                  />
                </div>
                {authError && (
                  <p role="alert" className="text-xs font-bold text-red-700">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-[19px] bg-[#1A1200] px-5 py-3 text-sm font-extrabold text-[#FFFBF1] transition-colors hover:bg-[#FFB800] hover:text-[#1A1200] cursor-pointer"
                >
                  Unlock Admin Portal
                </button>
              </form>
            </>
          )}
        </motion.div>
      </main>
    );
  }

  const atpCount = submissions.filter((s) => s.track === 'ATP').length;
  const dsgpCount = submissions.filter((s) => s.track === 'DSGP').length;
  const collabCount = submissions.filter(
    (s) => s.collaboration === 'Yes, Collaborate',
  ).length;
  const featuredCount = submissions.filter((s) => s.featured).length;

  return (
    <motion.main
      initial={{opacity: 0, y: 14}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.45, ease: [0.22, 1, 0.36, 1]}}
      className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10 space-y-7"
    >
      {/* Header + Mode Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#B57A00]">
            60 Seconds of Science · Operations Console
          </p>
          <h1 className="mt-1 text-[32px] font-black tracking-tight text-[#1A1200]">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-[15px] font-medium text-[#1A1200]/60">
            Inspect every registered dossier, control Featured Archive visibility, and
            sync with your Google Sheet.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Admin sections"
          className="inline-flex shrink-0 rounded-full bg-[#1A1200]/8 p-1 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'submissions'}
            onClick={() => setActiveTab('submissions')}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
              activeTab === 'submissions'
                ? 'bg-[#1A1200] text-[#FFFBF1]'
                : 'text-[#1A1200]/65 hover:text-[#1A1200]'
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Submissions</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sheets'}
            onClick={() => setActiveTab('sheets')}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
              activeTab === 'sheets'
                ? 'bg-[#1A1200] text-[#FFFBF1]'
                : 'text-[#1A1200]/65 hover:text-[#1A1200]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Google Sheets &amp; Code.gs</span>
          </button>
        </div>
      </div>

      {activeTab === 'submissions' && (
        <>
          {/* Site Visibility Controls */}
          <section
            aria-label="Public site visibility controls"
            className="sunny-glass-card rounded-[32px] p-6"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[17px] font-extrabold text-[#1A1200]">
                    Show Featured Archive on Public Site
                  </h2>
                  <p className="mt-1 text-[13px] font-medium leading-relaxed text-[#1A1200]/60">
                    Off by default while no teams have registered yet. Switch ON once you
                    mark approved projects as Featured below.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showFeaturedArchive}
                  aria-label="Show Featured Archive on Public Site"
                  onClick={() =>
                    void onUpdateSettings({
                      ...settings,
                      showFeaturedArchive: !settings.showFeaturedArchive,
                    })
                  }
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    settings.showFeaturedArchive
                      ? 'bg-[#FFB800] text-[#1A1200]'
                      : 'bg-[#1A1200]/10 text-[#1A1200]/75 hover:bg-[#1A1200]/16'
                  }`}
                >
                  {settings.showFeaturedArchive ? (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Visible</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hidden</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-start justify-between gap-4 border-t border-[#1A1200]/10 pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                <div>
                  <h2 className="text-[17px] font-extrabold text-[#1A1200]">
                    Accepting Project Submissions
                  </h2>
                  <p className="mt-1 text-[13px] font-medium leading-relaxed text-[#1A1200]/60">
                    Pause public intake anytime between recording cycles while keeping the
                    site live.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.intakeOpen}
                  aria-label="Accepting Project Submissions"
                  onClick={() =>
                    void onUpdateSettings({
                      ...settings,
                      intakeOpen: !settings.intakeOpen,
                    })
                  }
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                    settings.intakeOpen
                      ? 'bg-[#1A1200] text-[#FFB800]'
                      : 'bg-[#1A1200]/10 text-[#1A1200]/75'
                  }`}
                >
                  <span>{settings.intakeOpen ? 'Open' : 'Paused'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* KPI Strip */}
          <section
            aria-label="Submission metrics"
            className="grid grid-cols-2 gap-3.5 sm:grid-cols-5"
          >
            {[
              {label: 'Total Dossiers', value: submissions.length},
              {label: 'ATP Track', value: atpCount},
              {label: 'DSGP Track', value: dsgpCount},
              {label: 'Media Collabs', value: collabCount},
              {label: 'Featured Reels', value: featuredCount},
            ].map((kpi) => (
              <div key={kpi.label} className="sunny-card rounded-[28px] p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1200]/50">
                  {kpi.label}
                </p>
                <p className="mt-1.5 text-[28px] font-black tabular-nums text-[#1A1200]">
                  {kpi.value}
                </p>
              </div>
            ))}
          </section>

          {/* Filter & Action Toolbar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1 max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1A1200]/45"
                  aria-hidden="true"
                />
                <label htmlFor="admin-search" className="sr-only">
                  Search submissions
                </label>
                <input
                  id="admin-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search team, project, speaker, email..."
                  className="sunny-input w-full rounded-full py-2.5 pl-10 pr-4 text-sm font-semibold"
                />
              </div>

              <label htmlFor="admin-track-filter" className="sr-only">
                Filter by track
              </label>
              <select
                id="admin-track-filter"
                value={trackFilter}
                onChange={(e) => setTrackFilter(e.target.value as 'ALL' | ProjectTrack)}
                className="sunny-input rounded-full px-4 py-2.5 text-xs font-extrabold"
              >
                <option value="ALL">All Tracks</option>
                <option value="ATP">ATP Only</option>
                <option value="DSGP">DSGP Only</option>
              </select>

              <label htmlFor="admin-status-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="admin-status-filter"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | SubmissionStatus)
                }
                className="sunny-input rounded-full px-4 py-2.5 text-xs font-extrabold"
              >
                <option value="ALL">All Statuses</option>
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {scriptUrl && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void onRefreshFromSheets()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1200]/10 px-4 py-2.5 text-xs font-extrabold text-[#1A1200] transition-colors hover:bg-[#FFB800] disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Sync Sheet</span>
                </button>
              )}
              <button
                type="button"
                disabled={filtered.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1200] px-4 py-2.5 text-xs font-extrabold text-[#FFFBF1] transition-colors hover:bg-[#FFB800] hover:text-[#1A1200] disabled:opacity-40 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {syncStatus && (
            <p className="font-mono text-xs font-semibold text-[#9A6800]">{syncStatus}</p>
          )}

          {/* Split Workspace */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="sunny-glass-card overflow-hidden rounded-[32px] lg:col-span-7">
              {filtered.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-[19px] font-extrabold text-[#1A1200]">
                    {submissions.length === 0
                      ? 'No teams registered yet'
                      : 'No dossiers match your filter'}
                  </p>
                  <p className="mt-2 text-sm font-medium text-[#1A1200]/60">
                    {submissions.length === 0
                      ? 'As soon as ATP or DSGP teams submit the pitch form, their full details will appear here and in your Google Sheet.'
                      : 'Clear your search query or switch filters.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#1A1200]/8">
                  {filtered.map((item) => {
                    const isSelected = selectedSubmission?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`flex w-full items-start justify-between gap-4 p-5 text-left transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#FFB800]/16' : 'hover:bg-[#FFB800]/8'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-semibold text-[#1A1200]/55">
                            <span className="text-[#B57A00]">{item.dossierCode}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.track}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.status}</span>
                            {item.featured && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-bold text-[#1A1200]">★ Featured</span>
                              </>
                            )}
                          </div>
                          <p className="mt-1 truncate text-[17px] font-extrabold text-[#1A1200]">
                            {item.projectName}
                          </p>
                          <p className="mt-0.5 truncate text-xs font-semibold text-[#1A1200]/60">
                            {item.teamName} — Contact: {item.contactName}
                          </p>
                        </div>

                        <span className="shrink-0 font-mono text-[11px] font-medium text-[#1A1200]/45 tabular-nums">
                          {new Date(item.submittedAt).toLocaleDateString()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Detail Inspector */}
            <aside
              aria-label="Selected dossier details"
              className="sunny-glass-card rounded-[32px] p-6 lg:col-span-5"
            >
              {!selectedSubmission ? (
                <div className="py-10 text-center text-sm font-medium text-[#1A1200]/55">
                  Select a submission on the left to inspect all team, contact, speaker,
                  social, and consent details.
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="border-b border-[#1A1200]/10 pb-4">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs font-bold text-[#B57A00]">
                      <span>
                        {selectedSubmission.dossierCode} · {selectedSubmission.track}
                      </span>
                      <span className="font-medium text-[#1A1200]/45 tabular-nums">
                        {new Date(selectedSubmission.submittedAt).toLocaleString()}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-[23px] font-black text-[#1A1200]">
                      {selectedSubmission.projectName}
                    </h2>
                    <p className="mt-0.5 text-sm font-bold text-[#1A1200]/65">
                      Team: {selectedSubmission.teamName}
                    </p>
                  </div>

                  {/* Admin Controls */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="detail-status-select"
                        className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[#1A1200]/55"
                      >
                        Production Status
                      </label>
                      <select
                        id="detail-status-select"
                        value={selectedSubmission.status}
                        onChange={(e) =>
                          void onUpdateSubmission(selectedSubmission.id, {
                            status: e.target.value as SubmissionStatus,
                          })
                        }
                        className="sunny-input w-full rounded-[15px] px-3 py-2 text-xs font-extrabold"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateSubmission(selectedSubmission.id, {
                            featured: !selectedSubmission.featured,
                          })
                        }
                        className={`inline-flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-[15px] px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                          selectedSubmission.featured
                            ? 'bg-[#FFB800] text-[#1A1200]'
                            : 'bg-[#1A1200]/10 text-[#1A1200] hover:bg-[#1A1200]/16'
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {selectedSubmission.featured
                            ? 'Featured in Archive'
                            : 'Mark as Featured'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <dl className="space-y-3.5 border-t border-[#1A1200]/10 pt-4 text-sm">
                    <div>
                      <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1200]/50">
                        Primary Contact Person
                      </dt>
                      <dd className="mt-1 space-y-1 text-[#1A1200]">
                        <p className="font-bold">{selectedSubmission.contactName}</p>
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1A1200]/70">
                          <span>WhatsApp: {selectedSubmission.contactWhatsapp}</span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyValue(
                                'whatsapp',
                                selectedSubmission.contactWhatsapp,
                              )
                            }
                            className="inline-flex items-center gap-1 text-[#B57A00] hover:text-[#1A1200] cursor-pointer"
                          >
                            {copiedField === 'whatsapp' ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedField === 'whatsapp' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1A1200]/70">
                          <a
                            href={`mailto:${selectedSubmission.contactEmail}`}
                            className="underline decoration-[#1A1200]/30 hover:text-[#1A1200]"
                          >
                            {selectedSubmission.contactEmail}
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyValue('email', selectedSubmission.contactEmail)
                            }
                            className="inline-flex items-center gap-1 text-[#B57A00] hover:text-[#1A1200] cursor-pointer"
                          >
                            {copiedField === 'email' ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1200]/50">
                        On-Camera Speaker(s)
                      </dt>
                      <dd className="mt-1 font-semibold text-[#1A1200]">
                        {selectedSubmission.speakers}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1200]/50">
                        Avenue &amp; Project Goal
                      </dt>
                      <dd className="mt-1 font-medium leading-relaxed text-[#1A1200]/80">
                        {selectedSubmission.avenueGoal}
                      </dd>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1200]/50">
                          Media Collaboration
                        </dt>
                        <dd className="mt-1 text-xs font-bold text-[#1A1200]">
                          {selectedSubmission.collaboration}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1200]/50">
                          Publicity Consent
                        </dt>
                        <dd className="mt-1 text-xs font-bold text-emerald-800">
                          {selectedSubmission.consent ? 'Confirmed' : 'Missing'}
                        </dd>
                      </div>
                    </div>

                    <div>
                      <dt className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1200]/50">
                        Social Links
                      </dt>
                      <dd className="mt-1.5 flex flex-wrap gap-3 text-xs font-bold">
                        {sanitizeExternalUrl(selectedSubmission.instagram) ? (
                          <a
                            href={sanitizeExternalUrl(selectedSubmission.instagram)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#B57A00] underline hover:text-[#1A1200]"
                          >
                            <span>Instagram</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="font-medium text-[#1A1200]/45">
                            No Instagram provided
                          </span>
                        )}

                        {sanitizeExternalUrl(selectedSubmission.linkedin) ? (
                          <a
                            href={sanitizeExternalUrl(selectedSubmission.linkedin)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#B57A00] underline hover:text-[#1A1200]"
                          >
                            <span>LinkedIn</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="font-medium text-[#1A1200]/45">
                            No LinkedIn provided
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="border-t border-[#1A1200]/10 pt-4">
                    <button
                      type="button"
                      onClick={() => void onDeleteSubmission(selectedSubmission.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:text-red-900 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove Dossier Entry</span>
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </div>
        </>
      )}

      {/* Google Sheets & Code.gs Tab */}
      {activeTab === 'sheets' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <section className="sunny-glass-card rounded-[32px] p-6 sm:p-7 lg:col-span-5 space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-[#FFB800] text-[#1A1200]">
                <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[19px] font-extrabold text-[#1A1200]">
                  Connect Google Sheet API
                </h2>
                <p className="text-xs font-semibold text-[#1A1200]/55">
                  Link your deployed Apps Script Web App URL
                </p>
              </div>
            </div>

            <form onSubmit={handleConnectSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="apps-script-url"
                  className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#1A1200]/75"
                >
                  Apps Script Web App URL (/exec)
                </label>
                <input
                  id="apps-script-url"
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="sunny-input w-full rounded-[19px] px-4 py-3 font-mono text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="apps-script-token"
                  className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#1A1200]/75"
                >
                  Admin API Token (Session Memory Only)
                </label>
                <input
                  id="apps-script-token"
                  type="password"
                  value={tokenDraft}
                  onChange={(e) => setTokenDraft(e.target.value)}
                  placeholder="Matches Script Properties -> ADMIN_TOKEN"
                  className="sunny-input w-full rounded-[19px] px-4 py-3 text-sm font-semibold"
                />
              </div>

              {connectError && (
                <p role="alert" className="text-xs font-bold text-red-700">
                  {connectError}
                </p>
              )}
              {syncStatus && (
                <p className="font-mono text-xs font-semibold text-[#9A6800]">
                  {syncStatus}
                </p>
              )}

              <button
                type="submit"
                disabled={isSyncing}
                className="w-full min-h-[46px] rounded-[19px] bg-[#1A1200] px-5 py-3 text-sm font-extrabold text-[#FFFBF1] transition-colors hover:bg-[#FFB800] hover:text-[#1A1200] disabled:opacity-60 cursor-pointer"
              >
                {isSyncing ? 'Connecting & Syncing...' : 'Save Endpoint & Sync Sheet'}
              </button>
            </form>

            <div className="border-t border-[#1A1200]/10 pt-4 space-y-2.5 text-xs font-medium leading-relaxed text-[#1A1200]/70">
              <p className="font-extrabold uppercase tracking-wider text-[#B57A00]">
                4-Step Google Sheets Setup
              </p>
              <ol className="list-decimal space-y-1.5 pl-4">
                <li>
                  Create a Google Sheet, then open{' '}
                  <strong className="text-[#1A1200]">Extensions → Apps Script</strong>.
                </li>
                <li>
                  Paste the <code className="font-mono font-bold text-[#1A1200]">Code.gs</code>{' '}
                  script on the right and click Save.
                </li>
                <li>
                  In <strong className="text-[#1A1200]">Project Settings → Script Properties</strong>,
                  add <code className="font-mono font-bold text-[#1A1200]">ADMIN_TOKEN</code>{' '}
                  with your chosen passphrase, then run{' '}
                  <code className="font-mono font-bold text-[#1A1200]">setupSheets()</code> once.
                </li>
                <li>
                  Click <strong className="text-[#1A1200]">Deploy → New deployment → Web app</strong>{' '}
                  (Execute as: Me, Access: Anyone) and paste the{' '}
                  <code className="font-mono font-bold text-[#1A1200]">/exec</code> URL above.
                </li>
              </ol>
            </div>
          </section>

          <section className="sunny-glass-card rounded-[32px] p-6 sm:p-7 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[19px] font-extrabold text-[#1A1200]">
                  Code.gs — Google Apps Script API Endpoints
                </h2>
                <p className="text-xs font-semibold text-[#1A1200]/55">
                  Copy directly into Google Apps Script to store &amp; manage submissions in
                  Google Sheets.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyCodeGs()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB800] px-4 py-2 text-xs font-extrabold text-[#1A1200] transition-colors hover:bg-[#F0A800] cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Code.gs</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCodeGs}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1200]/10 px-4 py-2 text-xs font-extrabold text-[#1A1200] transition-colors hover:bg-[#1A1200]/16 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            <pre className="max-h-[480px] overflow-auto rounded-[22px] bg-[#1A1200] p-5 font-mono text-[11.5px] leading-relaxed text-[#FFF6DD]">
              <code>{APPS_SCRIPT_CODE_GS}</code>
            </pre>
          </section>
        </div>
      )}
    </motion.main>
  );
}
