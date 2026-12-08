import {useCallback, useEffect, useState} from 'react';
import {MotionConfig, motion} from 'motion/react';
import {ArrowRight, ExternalLink, X, CheckCircle2, Globe} from 'lucide-react';
import {Navbar} from './components/Navbar';
import {Preloader} from './components/Preloader';
import {StickerHero} from './components/StickerHero';
import {FeatureCards} from './components/FeatureCards';
import {PitchForm} from './components/PitchForm';
import {AdminPortal} from './components/AdminPortal';
import {
  createSubmissionRecord,
  DEFAULT_SITE_SETTINGS,
  sanitizeExternalUrl,
  type ProjectSubmission,
  type ProjectTrack,
  type SiteSettings,
  type SubmissionFormInput,
  type SubmissionStatus,
} from './lib/portalLogic';
import {
  fetchAdminSubmissions,
  fetchPublicConfig,
  isValidAppsScriptUrl,
  postDeleteSubmission,
  postProjectSubmission,
  postUpdateSettings,
  postUpdateSubmission,
} from './lib/appsScriptClient';

const STORAGE_SUBMISSIONS_KEY = 'embs_60s_submissions_v1';
const STORAGE_SETTINGS_KEY = 'embs_60s_settings_v1';
const STORAGE_SCRIPT_URL_KEY = 'embs_60s_script_url_v1';

const PHOTO_FILMING = '/src/assets/images/sticker_photo_filming_1796057887573.jpg';

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Drop Your Dossier',
    body: 'Share your track (ATP or DSGP), on-camera speakers, and a 2-sentence goal right below.',
  },
  {
    num: '02',
    title: '60s Hook Review',
    body: 'Our editorial crew helps shape your story into three punchy beats: problem, build, and impact.',
  },
  {
    num: '03',
    title: '15-Min Campus Shoot',
    body: 'Bring your prototype or live UI. We handle framing, studio lighting, and crisp lapel audio.',
  },
  {
    num: '04',
    title: 'Edit & Launch',
    body: 'Goes live on official IEEE EMBS IIT Instagram & LinkedIn — optionally as a team collab post.',
  },
];

type RouteMode = 'public' | 'featured' | 'admin';

function resolveRouteMode(): RouteMode {
  const normalized = window.location.pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/admin') return 'admin';
  if (normalized === '/featured') return 'featured';
  return 'public';
}

export default function App() {
  const [routeMode, setRouteMode] = useState<RouteMode>(() => resolveRouteMode());
  const [showPreloader, setShowPreloader] = useState<boolean>(
    () => resolveRouteMode() === 'public',
  );
  const [heroReady, setHeroReady] = useState<boolean>(
    () => resolveRouteMode() !== 'public',
  );

  useEffect(() => {
    function handlePopState() {
      const next = resolveRouteMode();
      setRouteMode(next);
      if (next !== 'public') {
        setShowPreloader(false);
      } else {
        setHeroReady(true);
      }
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleRevealStart = useCallback(() => {
    setHeroReady(true);
  }, []);

  const handlePreloaderFinish = useCallback(() => {
    setShowPreloader(false);
  }, []);

  const handleReturnPublic = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setRouteMode('public');
    setShowPreloader(false);
    setHeroReady(true);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleOpenFeatured = useCallback(() => {
    if (window.location.pathname !== '/featured') {
      window.history.pushState({}, '', '/featured');
    }
    setRouteMode('featured');
    setShowPreloader(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const [submissions, setSubmissions] = useState<ProjectSubmission[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SUBMISSIONS_KEY);
      return saved ? (JSON.parse(saved) as ProjectSubmission[]) : [];
    } catch {
      return [];
    }
  });

  const [settings, setSettings] = useState<SiteSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      return saved
        ? {...DEFAULT_SITE_SETTINGS, ...(JSON.parse(saved) as Partial<SiteSettings>)}
        : DEFAULT_SITE_SETTINGS;
    } catch {
      return DEFAULT_SITE_SETTINGS;
    }
  });

  const [scriptUrl, setScriptUrl] = useState<string>(() => {
    try {
      return (
        localStorage.getItem(STORAGE_SCRIPT_URL_KEY) ||
        import.meta.env.VITE_APPS_SCRIPT_URL ||
        ''
      );
    } catch {
      return import.meta.env.VITE_APPS_SCRIPT_URL || '';
    }
  });

  const [adminToken, setAdminToken] = useState<string>('');
  const [publicFeatured, setPublicFeatured] = useState<ProjectSubmission[]>([]);
  const [featuredTrackFilter, setFeaturedTrackFilter] = useState<'ALL' | ProjectTrack>('ALL');
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [previewItem, setPreviewItem] = useState<ProjectSubmission | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SUBMISSIONS_KEY, JSON.stringify(submissions));
    } catch {
      // Ignore storage errors
    }
  }, [submissions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    if (!isValidAppsScriptUrl(scriptUrl)) return;
    let cancelled = false;
    fetchPublicConfig(scriptUrl)
      .then((res) => {
        if (cancelled || !res.ok) return;
        if (res.settings) setSettings(res.settings);
        if (Array.isArray(res.featured)) {
          setPublicFeatured(
            res.featured.map((item) => ({...item, featured: true})),
          );
        }
      })
      .catch(() => {
        // Keep local fallback
      });
    return () => {
      cancelled = true;
    };
  }, [scriptUrl]);

  async function handleSubmitDossier(
    input: SubmissionFormInput,
  ): Promise<ProjectSubmission> {
    if (isValidAppsScriptUrl(scriptUrl)) {
      const response = await postProjectSubmission(scriptUrl, input);
      if (!response.ok || !response.submission) {
        throw new Error(response.error || 'Google Sheet rejected the submission.');
      }
      setSubmissions((prev) => [response.submission!, ...prev]);
      return response.submission;
    }

    const localRecord = createSubmissionRecord(input, submissions);
    console.log('[IEEE EMBS IIT · 60 Seconds of Science] Dossier Payload:', localRecord);
    setSubmissions((prev) => [localRecord, ...prev]);
    return localRecord;
  }

  async function handleUpdateSettings(next: SiteSettings) {
    setSettings(next);
    if (isValidAppsScriptUrl(scriptUrl) && adminToken) {
      setIsSyncing(true);
      try {
        const res = await postUpdateSettings(scriptUrl, adminToken, next);
        setSyncStatus(
          res.ok
            ? 'Site visibility settings synced to Google Sheet.'
            : `Sheet sync error: ${res.error || 'Check admin token.'}`,
        );
      } catch (err) {
        setSyncStatus(
          `Sheet sync error: ${err instanceof Error ? err.message : 'Network error'}`,
        );
      } finally {
        setIsSyncing(false);
      }
    }
  }

  async function handleUpdateSubmission(
    id: string,
    patch: {status?: SubmissionStatus; featured?: boolean},
  ) {
    setSubmissions((prev) =>
      prev.map((item) => (item.id === id ? {...item, ...patch} : item)),
    );
    if (isValidAppsScriptUrl(scriptUrl) && adminToken) {
      setIsSyncing(true);
      try {
        const res = await postUpdateSubmission(scriptUrl, adminToken, id, patch);
        setSyncStatus(
          res.ok
            ? 'Updated dossier saved to Google Sheet.'
            : `Sheet update error: ${res.error || 'Unauthorized.'}`,
        );
      } catch (err) {
        setSyncStatus(
          `Sheet update error: ${err instanceof Error ? err.message : 'Network error'}`,
        );
      } finally {
        setIsSyncing(false);
      }
    }
  }

  async function handleDeleteSubmission(id: string) {
    setSubmissions((prev) => prev.filter((item) => item.id !== id));
    if (isValidAppsScriptUrl(scriptUrl) && adminToken) {
      setIsSyncing(true);
      try {
        const res = await postDeleteSubmission(scriptUrl, adminToken, id);
        setSyncStatus(
          res.ok
            ? 'Entry removed from Google Sheet.'
            : `Delete error: ${res.error || 'Unauthorized.'}`,
        );
      } catch (err) {
        setSyncStatus(
          `Delete error: ${err instanceof Error ? err.message : 'Network error'}`,
        );
      } finally {
        setIsSyncing(false);
      }
    }
  }

  async function handleConnectSheets(url: string, token: string) {
    setScriptUrl(url);
    setAdminToken(token);
    try {
      if (url) {
        localStorage.setItem(STORAGE_SCRIPT_URL_KEY, url);
      } else {
        localStorage.removeItem(STORAGE_SCRIPT_URL_KEY);
      }
    } catch {
      // Ignore restricted storage
    }

    if (!url) {
      setSyncStatus('Disconnected from Google Sheets. Using local browser storage.');
      return;
    }

    setIsSyncing(true);
    setSyncStatus('');
    try {
      if (token) {
        const res = await fetchAdminSubmissions(url, token);
        if (!res.ok) throw new Error(res.error || 'Could not authenticate admin token.');
        if (res.settings) setSettings(res.settings);
        if (Array.isArray(res.submissions)) setSubmissions(res.submissions);
        setSyncStatus(
          `Connected! Loaded ${res.submissions?.length ?? 0} submission(s) from Google Sheet.`,
        );
      } else {
        const pub = await fetchPublicConfig(url);
        if (!pub.ok) throw new Error(pub.error || 'Endpoint returned an error.');
        if (pub.settings) setSettings(pub.settings);
        setSyncStatus('Public endpoint connected. Add your Admin Token to load all rows.');
      }
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleRefreshFromSheets() {
    if (!isValidAppsScriptUrl(scriptUrl)) return;
    await handleConnectSheets(scriptUrl, adminToken);
  }

  const featuredFromSubmissions = submissions.filter((s) => s.featured);
  const featuredSubmissions = adminToken
    ? featuredFromSubmissions
    : (() => {
        const merged = new Map<string, ProjectSubmission>();
        for (const item of publicFeatured) merged.set(item.id, item);
        for (const item of featuredFromSubmissions) merged.set(item.id, item);
        return Array.from(merged.values());
      })();

  const activeMode: RouteMode =
    routeMode === 'featured' && !settings.showFeaturedArchive ? 'public' : routeMode;

  const filteredFeatured =
    featuredTrackFilter === 'ALL'
      ? featuredSubmissions
      : featuredSubmissions.filter((item) => item.track === featuredTrackFilter);

  return (
    <MotionConfig reducedMotion="user">
      {activeMode === 'public' && showPreloader && (
        <Preloader
          onRevealStart={handleRevealStart}
          onFinish={handlePreloaderFinish}
        />
      )}
      <div id="top" className="min-h-screen flex flex-col overflow-x-clip">
        <Navbar
          mode={activeMode}
          settings={settings}
          onOpenFeatured={handleOpenFeatured}
          onReturnPublic={handleReturnPublic}
        />

        {activeMode === 'admin' ? (
          <AdminPortal
            submissions={submissions}
            settings={settings}
            scriptUrl={scriptUrl}
            adminToken={adminToken}
            syncStatus={syncStatus}
            isSyncing={isSyncing}
            onUpdateSettings={handleUpdateSettings}
            onUpdateSubmission={handleUpdateSubmission}
            onDeleteSubmission={handleDeleteSubmission}
            onConnectSheets={handleConnectSheets}
            onRefreshFromSheets={handleRefreshFromSheets}
          />
        ) : activeMode === 'featured' ? (
          <main className="flex-1 mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#047857]">
                  60 Seconds of Science · Official Showcase
                </p>
                <h1 className="mt-1.5 text-[34px] font-black tracking-tight text-[#071F15] sm:text-[44px]">
                  Featured Projects
                </h1>
                <p className="mt-2 max-w-2xl text-[15px] font-medium leading-relaxed text-[#071F15]/65">
                  Explore student builds selected by IEEE EMBS IIT, watch their story, and
                  visit each project&apos;s live landing page.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'ATP', 'DSGP'] as const).map((tr) => (
                  <button
                    key={tr}
                    type="button"
                    onClick={() => setFeaturedTrackFilter(tr)}
                    className={`rounded-full px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                      featuredTrackFilter === tr
                        ? 'bg-[#071F15] text-[#F4FBF7]'
                        : 'bg-[#071F15]/10 text-[#071F15]/75 hover:bg-[#10B981]/30'
                    }`}
                  >
                    {tr === 'ALL' ? 'All Tracks' : tr}
                  </button>
                ))}
              </div>
            </div>

            {filteredFeatured.length === 0 ? (
              <div className="sunny-card mt-10 p-10 text-center">
                <p className="text-[20px] font-extrabold text-[#071F15]">
                  No featured projects published yet
                </p>
                <p className="mx-auto mt-2 max-w-md text-[15px] font-medium text-[#071F15]/60">
                  Featured builds marked in the Admin Portal will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFeatured.map((item, idx) => {
                  const lp = sanitizeExternalUrl(item.landingPage);
                  return (
                    <motion.div
                      key={item.id}
                      initial={{opacity: 0, y: 22}}
                      animate={{opacity: 1, y: 0}}
                      transition={{duration: 0.45, delay: idx * 0.05}}
                      className="sunny-card feature-card-hover flex flex-col justify-between p-7 text-left"
                    >
                      <div>
                        <div className="flex items-center justify-between font-mono text-xs font-bold text-[#047857]">
                          <span>{item.dossierCode}</span>
                          <span className="rounded-full bg-[#071F15] px-2.5 py-0.5 text-[10px] text-[#34D399]">
                            {item.track}
                          </span>
                        </div>
                        <h2 className="mt-3 text-[21px] font-black text-[#071F15]">
                          {item.projectName}
                        </h2>
                        <p className="mt-1 text-xs font-bold text-[#071F15]/55">
                          {item.teamName}
                        </p>
                        <p className="mt-3 line-clamp-3 text-[14.5px] font-medium leading-relaxed text-[#071F15]/65">
                          {item.avenueGoal}
                        </p>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#071F15]/8 pt-4">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#071F15] hover:text-[#047857] cursor-pointer"
                        >
                          <span>Inspect Dossier</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {lp && (
                          <a
                            href={lp}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-[#10B981] px-3 py-1.5 text-[11px] font-extrabold text-[#071F15] transition-colors hover:bg-[#0EA572]"
                          >
                            <Globe className="h-3 w-3" aria-hidden="true" />
                            <span>Landing Page</span>
                          </a>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </main>
        ) : (
          <main className="flex-1">
            {/* SECTION 1: STICKER-COLLAGE HERO WITH FROSTED IPHONE & QR CARD */}
            <StickerHero ready={heroReady} />

            {/* SECTION 2: FOUR CHUNKY 40PX ROUNDED LINK/TRACK CARDS */}
            <FeatureCards />

            {/* ABOUT THE SERIES (SMOOTH SCROLL FADE-IN) */}
            <section id="about" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
                <motion.div
                  initial={{opacity: 0, y: 26}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={{once: true, amount: 0.25}}
                  transition={{duration: 0.6, ease: [0.22, 1, 0.36, 1]}}
                  className="flex flex-col justify-center lg:col-span-6"
                >
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#047857]">
                    About 60 Seconds of Science
                  </p>
                  <h2 className="mt-2.5 text-[32px] font-black leading-[1.08] tracking-tight text-[#071F15] text-balance sm:text-[40px]">
                    Real student builds deserve more than a quiet grading folder.
                  </h2>
                  <p className="mt-4 text-[16px] font-medium leading-relaxed text-[#071F15]/68">
                    Every semester at IIT, ATP and DSGP teams build biosensors, clinical
                    AI tools, wearables, and software prototypes that solve genuine
                    problems. <strong className="font-extrabold text-[#071F15]">IEEE EMBS IIT</strong>{' '}
                    launched <strong className="font-extrabold text-[#071F15]">60 Seconds of Science</strong>{' '}
                    to put your team in front of the camera and introduce your work to the
                    entire campus, alumni, and industry community.
                  </p>

                  <ul className="mt-6 space-y-3 text-[15px] font-semibold text-[#071F15]/82">
                    {[
                      'Zero filming stress — our crew brings lighting, lapel mics, and framing.',
                      'Optional co-authored Instagram & LinkedIn collaboration posts.',
                      'A sharp 60-second portfolio video you can share on LinkedIn and CVs.',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>

                <motion.div
                  initial={{opacity: 0, y: 26, scale: 0.97}}
                  whileInView={{opacity: 1, y: 0, scale: 1}}
                  viewport={{once: true, amount: 0.25}}
                  transition={{duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1]}}
                  className="lg:col-span-6"
                >
                  <div className="sunny-glass-card flex h-full flex-col overflow-hidden rounded-[40px] p-4">
                    <div className="relative flex-1 overflow-hidden rounded-[28px]">
                      <img
                        src={PHOTO_FILMING}
                        alt="Sunlit campus studio desk with smartphone creator rig filming a student biomedical prototype"
                        referrerPolicy="no-referrer"
                        className="h-full w-full min-h-[280px] object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between px-3 pt-4 pb-1 text-xs font-bold text-[#071F15]/60">
                      <span>Campus studio capture · Lighting &amp; audio included</span>
                      <span className="rounded-full bg-[#10B981]/18 px-3 py-1 text-[#047857]">
                        60S REEL
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </section>

            {/* HOW IT WORKS (4-STEP SCROLL REVEAL) */}
            <section
              id="how-it-works"
              className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16"
            >
              <motion.div
                initial={{opacity: 0, y: 20}}
                whileInView={{opacity: 1, y: 0}}
                viewport={{once: true, amount: 0.3}}
                transition={{duration: 0.55, ease: [0.22, 1, 0.36, 1]}}
                className="text-center max-w-2xl mx-auto"
              >
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#047857]">
                  How It Works
                </p>
                <h2 className="mt-2 text-[30px] font-black tracking-tight text-[#071F15] sm:text-[38px]">
                  Four easy steps to your 60-second spotlight.
                </h2>
              </motion.div>

              <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {WORKFLOW_STEPS.map((step, i) => (
                  <motion.div
                    key={step.num}
                    initial={{opacity: 0, y: 26}}
                    whileInView={{opacity: 1, y: 0}}
                    viewport={{once: true, amount: 0.25}}
                    transition={{
                      duration: 0.52,
                      delay: i * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="sunny-glass-card rounded-[32px] p-6"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#10B981] font-mono text-xs font-extrabold text-[#071F15]">
                      {step.num}
                    </span>
                    <h3 className="mt-4 text-[18px] font-extrabold text-[#071F15]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[14.5px] font-medium leading-relaxed text-[#071F15]/60">
                      {step.body}
                    </p>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* CONDITIONAL FEATURED ARCHIVE (HIDDEN BY DEFAULT UNTIL TOGGLED ON IN ADMIN) */}
            {settings.showFeaturedArchive && (
              <section
                id="archive"
                data-testid="featured-archive-section"
                className="mx-auto max-w-6xl px-5 py-16 sm:px-8"
              >
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#047857]">
                      Published Spotlight Reels
                    </p>
                    <h2 className="mt-1.5 text-[32px] font-black tracking-tight text-[#071F15] sm:text-[38px]">
                      Featured Archive
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#10B981]/18 px-4 py-1.5 text-xs font-extrabold text-[#047857] tabular-nums">
                      {featuredSubmissions.length} featured{' '}
                      {featuredSubmissions.length === 1 ? 'project' : 'projects'}
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenFeatured}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#071F15] px-4 py-1.5 text-xs font-extrabold text-[#F4FBF7] transition-colors hover:bg-[#10B981] hover:text-[#071F15] cursor-pointer"
                    >
                      <span>Open Featured Page</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {featuredSubmissions.length === 0 ? (
                  <div className="sunny-card mt-8 p-10 text-center">
                    <p className="text-[20px] font-extrabold text-[#071F15]">
                      First season reels are filming now
                    </p>
                    <p className="mx-auto mt-2 max-w-md text-[15px] font-medium text-[#071F15]/60">
                      Once teams finish filming and reels are marked Featured in the Admin
                      Portal, they will appear right here.
                    </p>
                  </div>
                ) : (
                  <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {featuredSubmissions.map((item, idx) => {
                      const lp = sanitizeExternalUrl(item.landingPage);
                      return (
                        <motion.div
                          key={item.id}
                          initial={{opacity: 0, y: 22}}
                          whileInView={{opacity: 1, y: 0}}
                          viewport={{once: true, amount: 0.2}}
                          transition={{duration: 0.45, delay: idx * 0.06}}
                          className="sunny-card feature-card-hover flex flex-col justify-between p-7 text-left"
                        >
                          <div>
                            <div className="flex items-center justify-between font-mono text-xs font-bold text-[#047857]">
                              <span>{item.dossierCode}</span>
                              <span className="rounded-full bg-[#071F15] px-2.5 py-0.5 text-[10px] text-[#34D399]">
                                {item.track}
                              </span>
                            </div>
                            <h3 className="mt-3 text-[21px] font-black text-[#071F15]">
                              {item.projectName}
                            </h3>
                            <p className="mt-1 text-xs font-bold text-[#071F15]/55">
                              {item.teamName}
                            </p>
                            <p className="mt-3 line-clamp-3 text-[14.5px] font-medium leading-relaxed text-[#071F15]/65">
                              {item.avenueGoal}
                            </p>
                          </div>
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#071F15]/8 pt-4">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#071F15] hover:text-[#047857] cursor-pointer"
                            >
                              <span>Inspect Dossier</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            {lp && (
                              <a
                                href={lp}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full bg-[#10B981] px-3 py-1 text-[11px] font-extrabold text-[#071F15] transition-colors hover:bg-[#0EA572]"
                              >
                                <Globe className="h-3 w-3" aria-hidden="true" />
                                <span>Landing Page</span>
                              </a>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* SUBMISSION SECTION */}
            <section id="submit" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
                <motion.div
                  initial={{opacity: 0, y: 24}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={{once: true, amount: 0.25}}
                  transition={{duration: 0.55, ease: [0.22, 1, 0.36, 1]}}
                  className="lg:col-span-4 lg:sticky lg:top-24 space-y-4"
                >
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#047857]">
                    Team Registration
                  </p>
                  <h2 className="text-[32px] font-black leading-[1.08] tracking-tight text-[#071F15] text-balance">
                    Ready for your 60 seconds?
                  </h2>
                  <p className="text-[15px] font-medium leading-relaxed text-[#071F15]/60">
                    Submitting takes less than two minutes. Drop your team info, on-camera
                    speaker(s), and what your project solves.
                  </p>

                  <div className="sunny-card rounded-[28px] p-5 space-y-2.5 text-[13.5px] font-semibold leading-relaxed text-[#071F15]/70">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#047857]">
                      Quick Checklist
                    </p>
                    <p>• Open to all current IIT ATP and DSGP teams.</p>
                    <p>• Have your project landing page URL ready (mandatory).</p>
                    <p>• Have at least one teammate ready for a 15-min campus shoot.</p>
                    <p>
                      • Add Instagram / LinkedIn links if you want a joint collab post.
                    </p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{opacity: 0, y: 28}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={{once: true, amount: 0.15}}
                  transition={{duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1]}}
                  className="lg:col-span-8"
                >
                  <PitchForm
                    settings={settings}
                    isConnectedToSheets={isValidAppsScriptUrl(scriptUrl)}
                    onSubmitDossier={handleSubmitDossier}
                  />
                </motion.div>
              </div>
            </section>
          </main>
        )}

        {/* Featured Dossier Preview Modal */}
        {previewItem && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-project-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#071F15]/35 p-4 backdrop-blur-md"
            onClick={() => setPreviewItem(null)}
          >
            <motion.div
              initial={{opacity: 0, scale: 0.94, y: 12}}
              animate={{opacity: 1, scale: 1, y: 0}}
              transition={{duration: 0.28, ease: [0.22, 1, 0.36, 1]}}
              className="sunny-glass-card w-full max-w-xl rounded-[36px] bg-[#F4FBF7]/95 p-7 sm:p-9 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#071F15]/10 pb-4">
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#047857]">
                    {previewItem.dossierCode} · {previewItem.track}
                  </p>
                  <h3
                    id="modal-project-title"
                    className="mt-1 text-[26px] font-black text-[#071F15]"
                  >
                    {previewItem.projectName}
                  </h3>
                  <p className="mt-0.5 text-sm font-bold text-[#071F15]/60">
                    Team: {previewItem.teamName}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close dossier preview"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-full bg-[#071F15]/10 p-2 text-[#071F15] hover:bg-[#10B981] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#071F15]/45">
                  Avenue &amp; Project Goal
                </p>
                <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-[#071F15]/80">
                  {previewItem.avenueGoal}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-[#071F15]/10 pt-4 text-sm">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#071F15]/45">
                    On-Camera Speaker(s)
                  </p>
                  <p className="mt-1 font-bold text-[#071F15]">{previewItem.speakers}</p>
                </div>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#071F15]/45">
                    Publication Format
                  </p>
                  <p className="mt-1 font-bold text-[#071F15]">
                    {previewItem.collaboration}
                  </p>
                </div>
              </div>

              {(sanitizeExternalUrl(previewItem.landingPage) ||
                sanitizeExternalUrl(previewItem.instagram) ||
                sanitizeExternalUrl(previewItem.linkedin)) && (
                <div className="flex flex-wrap items-center gap-4 border-t border-[#071F15]/10 pt-4 text-xs font-extrabold">
                  {sanitizeExternalUrl(previewItem.landingPage) && (
                    <a
                      href={sanitizeExternalUrl(previewItem.landingPage)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-[#071F15] transition-colors hover:bg-[#0EA572]"
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Visit Landing Page</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {sanitizeExternalUrl(previewItem.instagram) && (
                    <a
                      href={sanitizeExternalUrl(previewItem.instagram)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#047857] hover:text-[#071F15]"
                    >
                      <span>Instagram</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {sanitizeExternalUrl(previewItem.linkedin) && (
                    <a
                      href={sanitizeExternalUrl(previewItem.linkedin)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#047857] hover:text-[#071F15]"
                    >
                      <span>LinkedIn</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}

        {/* SECTION 3: FOOTER + GIANT CROPPED FADED PALE-EMERALD WORDMARK */}
        <footer className="relative overflow-hidden border-t border-[#071F15]/8 pt-16">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
              {/* Left: Official Logo Lockup + Social Icons + Copyright */}
              <div className="md:col-span-5 space-y-4">
                <a
                  href="https://embs.iit.ac.lk/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center transition-opacity hover:opacity-80"
                >
                  <img
                    src="/logos/IEEE_EMBS_WIDE_BLACK_TRANSPARENT.png"
                    alt="IEEE EMBS Student Branch Chapter at Informatics Institute of Technology"
                    className="h-10 w-auto object-contain sm:h-11"
                  />
                </a>
                <p className="max-w-xs text-[14px] font-medium leading-relaxed text-[#071F15]/58">
                  60 Seconds of Science — spotlighting student biomedical, applied tech,
                  and data science builds across IIT.
                </p>

                <div className="flex items-center gap-2.5 pt-1">
                  {[
                    {
                      label: 'Instagram',
                      href: 'https://instagram.com/ieeeembs_iit',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <rect x="3" y="3" width="18" height="18" rx="5" />
                          <circle cx="12" cy="12" r="4" />
                          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                        </svg>
                      ),
                    },
                    {
                      label: 'LinkedIn',
                      href: 'https://www.linkedin.com/in/ieeeembsiit/',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
                          <rect x="2" y="9" width="4" height="12" />
                          <circle cx="4" cy="4" r="2" />
                        </svg>
                      ),
                    },
                    {
                      label: 'YouTube',
                      href: 'https://www.youtube.com/@ieeeembs_iit',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <rect x="2.5" y="5" width="19" height="14" rx="4" />
                          <polygon points="10,9 16,12 10,15" fill="currentColor" stroke="none" />
                        </svg>
                      ),
                    },
                    {
                      label: 'TikTok',
                      href: 'https://tiktok.com/@ieeeembs_iit',
                      icon: (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                        </svg>
                      ),
                    },
                  ].map((soc) => (
                    <a
                      key={soc.label}
                      href={soc.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`IEEE EMBS IIT on ${soc.label}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#071F15]/8 text-[#071F15]/75 transition-colors hover:bg-[#10B981] hover:text-[#071F15]"
                    >
                      {soc.icon}
                    </a>
                  ))}
                </div>

                <p className="pt-2 text-[13px] font-semibold text-[#071F15]/44">
                  © 2026 IEEE EMBS Student Branch Chapter · IIT
                </p>
              </div>

              {/* Three Link Columns */}
              <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
                <div>
                  <h3 className="text-[14px] font-extrabold text-[#071F15]">Program</h3>
                  <ul className="mt-3.5 space-y-2.5 text-[14px] font-semibold text-[#071F15]/58">
                    <li>
                      <a href="/#about" className="hover:text-[#071F15] transition-colors">
                        About Series
                      </a>
                    </li>
                    <li>
                      <a href="/#tracks" className="hover:text-[#071F15] transition-colors">
                        ATP Track
                      </a>
                    </li>
                    <li>
                      <a href="/#tracks" className="hover:text-[#071F15] transition-colors">
                        DSGP Track
                      </a>
                    </li>
                    <li>
                      <a
                        href="/#how-it-works"
                        className="hover:text-[#071F15] transition-colors"
                      >
                        How It Works
                      </a>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-[14px] font-extrabold text-[#071F15]">Participate</h3>
                  <ul className="mt-3.5 space-y-2.5 text-[14px] font-semibold text-[#071F15]/58">
                    <li>
                      <a href="/#submit" className="hover:text-[#071F15] transition-colors">
                        Submit Dossier
                      </a>
                    </li>
                    <li>
                      <a href="/#submit" className="hover:text-[#071F15] transition-colors">
                        Media Collabs
                      </a>
                    </li>
                    {settings.showFeaturedArchive && (
                      <li>
                        <a
                          href="/featured"
                          onClick={(e) => {
                            e.preventDefault();
                            handleOpenFeatured();
                          }}
                          className="hover:text-[#071F15] transition-colors"
                        >
                          Featured Projects
                        </a>
                      </li>
                    )}
                  </ul>
                </div>

                <div>
                  <h3 className="text-[14px] font-extrabold text-[#071F15]">Chapter</h3>
                  <ul className="mt-3.5 space-y-2.5 text-[14px] font-semibold text-[#071F15]/58">
                    <li>
                      <a
                        href="https://embs.iit.ac.lk/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#071F15] transition-colors"
                      >
                        Official Website
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://linktr.ee/ieeeembsiit"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#071F15] transition-colors"
                      >
                        Linktree Hub
                      </a>
                    </li>
                    <li>
                      <a href="/#about" className="hover:text-[#071F15] transition-colors">
                        Campus Studio
                      </a>
                    </li>
                    <li>
                      <a href="/#submit" className="hover:text-[#071F15] transition-colors">
                        Team Registration
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* GIANT CROPPED FADED PALE-GOLD WORDMARK */}
          <div className="mt-12 w-full overflow-hidden px-3 text-center -mb-[0.14em]">
            <p
              aria-hidden="true"
              className="footer-wordmark whitespace-nowrap uppercase text-[clamp(1.55rem,7.2vw,7.4rem)]"
            >
              60 SECONDS OF SCIENCE
            </p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
