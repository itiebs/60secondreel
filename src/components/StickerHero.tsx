import {useState, type MouseEvent, type CSSProperties} from 'react';
import {motion} from 'motion/react';
import {Camera, ChevronDown, ArrowRight} from 'lucide-react';
import {BrandMark} from './BrandMark';

const PHOTO_PROTOTYPE = '/src/assets/images/sticker_photo_prototype_1796057887141.jpg';
const PHOTO_FILMING = '/src/assets/images/sticker_photo_filming_1796057887573.jpg';
const PHOTO_WAVEFORM = '/src/assets/images/sticker_photo_waveform_1796057891782.jpg';

const PHONE_ICONS = [
  {bg: 'linear-gradient(155deg, #D1FAE5, #6EE7B7)', label: 'Cam'},
  {bg: 'linear-gradient(155deg, #CCFBF1, #5EEAD4)', label: 'Lab'},
  {bg: 'linear-gradient(155deg, #CFE4FF, #8EC0FF)', label: 'Notes'},
  {bg: 'emerald-brand', label: '60s'},
  {bg: 'linear-gradient(155deg, #E9D5FF, #C084FC)', label: 'Docs'},
  {bg: 'linear-gradient(155deg, #D8F3F5, #81E6D9)', label: 'Edit'},
  {bg: 'linear-gradient(155deg, #ECFDF5, #A7F3D0)', label: 'Reel'},
  {bg: 'linear-gradient(155deg, #E0E7FF, #A5B4FC)', label: 'Data'},
];

function GlossyHeartSvg({size = 54}: {size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="emeraldHeartGrad" x1="12" y1="8" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <path
        d="M32 55.5C30.8 55.5 29.7 55 28.8 54.2C17.4 44.8 8 36.4 8 24.4C8 15.8 14.7 9.5 22.8 9.5C27.2 9.5 30.8 11.6 32 14.5C33.2 11.6 36.8 9.5 41.2 9.5C49.3 9.5 56 15.8 56 24.4C56 36.4 46.6 44.8 35.2 54.2C34.3 55 33.2 55.5 32 55.5Z"
        fill="url(#emeraldHeartGrad)"
        stroke="#FFFFFF"
        strokeWidth="3.5"
      />
      <ellipse
        cx="22"
        cy="20"
        rx="5.5"
        ry="3"
        transform="rotate(-28 22 20)"
        fill="#FFFFFF"
        opacity="0.65"
      />
    </svg>
  );
}

function WavyScienceBadge() {
  return (
    <div
      className="relative flex h-[86px] w-[86px] items-center justify-center select-none"
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full drop-shadow-md">
        <path
          d="M50 4 L60 12 L73 9 L78 21 L91 26 L88 39 L96 50 L88 61 L91 74 L78 79 L73 91 L60 88 L50 96 L40 88 L27 91 L22 79 L9 74 L12 61 L4 50 L12 39 L9 26 L22 21 L27 9 L40 12 Z"
          fill="#10B981"
          stroke="#071F15"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative z-10 text-center text-[9.5px] font-black uppercase leading-[1.05] tracking-tight text-[#071F15]">
        60 SEC
        <br />
        OF
        <br />
        SCIENCE
      </span>
    </div>
  );
}

function QrMatrixSvg() {
  const cells = [
    [1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1],
    [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1],
    [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    [1, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 1, 1],
    [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1],
    [1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0],
    [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1],
    [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0],
    [1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1],
    [1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1],
  ];

  return (
    <svg viewBox="0 0 130 130" className="h-[116px] w-[116px]" aria-hidden="true">
      {cells.map((row, r) =>
        row.map((val, c) => {
          // Leave clean rounded window in the middle for camera icon
          const inCenter = r >= 4 && r <= 8 && c >= 4 && c <= 8;
          if (!val || inCenter) return null;
          return (
            <rect
              key={`${r}-${c}`}
              x={c * 10 + 1}
              y={r * 10 + 1}
              width="8"
              height="8"
              rx="2.4"
              fill="#071F15"
            />
          );
        }),
      )}
    </svg>
  );
}

export function StickerHero({ready = true}: {ready?: boolean}) {
  const [parallax, setParallax] = useState({x: 0, y: 0});
  const [qrHovered, setQrHovered] = useState(false);

  function handleMouseMove(e: MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({x: nx, y: ny});
  }

  function handleMouseLeave() {
    setParallax({x: 0, y: 0});
  }

  function layerStyle(depth: number, rot: string): CSSProperties {
    return {
      transform: `translate3d(${(parallax.x * depth).toFixed(1)}px, ${(parallax.y * depth).toFixed(1)}px, 0)`,
      transition: 'transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)',
      ['--base-rot' as string]: rot,
    };
  }

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden pt-2 pb-14 sm:pt-4 sm:pb-20"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* CENTERPIECE STICKER COLLAGE + FROSTED IPHONE + QR CARD */}
        <motion.div
          initial={{opacity: 0, y: 18, scale: 0.88}}
          animate={
            ready
              ? {opacity: 1, y: 0, scale: 1}
              : {opacity: 0, y: 18, scale: 0.88}
          }
          transition={{duration: 0.72, ease: [0.22, 1, 0.36, 1]}}
          className="relative mx-auto flex h-[365px] w-full max-w-[920px] items-center justify-center sm:h-[415px]"
        >
          {/* --- LEFT SIDE STICKERS & PHOTO BUBBLES --- */}

          {/* Pair of glossy yellow 3D hearts */}
          <div
            style={layerStyle(-18, '-12deg')}
            className="pointer-events-none absolute left-[4%] top-[8%] z-10 hidden sm:block md:left-[8%]"
          >
            <div className="animate-bob-a flex items-center -space-x-4">
              <GlossyHeartSvg size={50} />
              <div className="translate-y-4 rotate-12">
                <GlossyHeartSvg size={38} />
              </div>
            </div>
          </div>

          {/* Photo Bubble 1: Sunlit student prototype desk */}
          <div
            style={layerStyle(-14, '-9deg')}
            className="pointer-events-none absolute left-[2%] top-[28%] z-20 sm:left-[7%] md:left-[12%]"
          >
            <div className="animate-bob-b sticker-photo h-[86px] w-[86px] overflow-hidden sm:h-[118px] sm:w-[118px]">
              <img
                src={PHOTO_PROTOTYPE}
                alt="Sunlit university desk with biomedical wearable prototype and notes"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Wavy gold + black outlined 60 SECONDS OF SCIENCE badge */}
          <div
            style={layerStyle(-22, '-7deg')}
            className="pointer-events-none absolute left-[17%] top-[4%] z-20 hidden md:block lg:left-[23%]"
          >
            <div className="animate-bob-c">
              <WavyScienceBadge />
            </div>
          </div>

          {/* "I ♥ EMBS IIT" pill sticker */}
          <div
            style={layerStyle(-16, '-6deg')}
            className="pointer-events-none absolute bottom-[22%] left-[5%] z-20 hidden sm:block md:left-[15%]"
          >
            <div className="animate-bob-a rounded-full border-2 border-[#071F15] bg-white px-4 py-1.5 text-[13px] font-black tracking-tight text-[#071F15] shadow-md">
              I <span className="text-[#10B981]">♥</span> EMBS IIT
            </div>
          </div>

          {/* Forest-ink "ATP & DSGP" pill sticker */}
          <div
            style={layerStyle(-20, '8deg')}
            className="pointer-events-none absolute bottom-[8%] left-[19%] z-20 hidden md:block lg:left-[24%]"
          >
            <div className="animate-bob-b rounded-full bg-[#071F15] px-4 py-1.5 text-[12px] font-extrabold uppercase tracking-wider text-[#34D399] shadow-lg">
              ATP · DSGP
            </div>
          </div>

          {/* --- RIGHT SIDE STICKERS & PHOTO BUBBLES --- */}

          {/* Rotated emerald stamp repeating "60S · ATP · DSGP" */}
          <div
            style={layerStyle(18, '11deg')}
            className="pointer-events-none absolute right-[16%] top-[4%] z-10 hidden md:block lg:right-[21%]"
          >
            <div className="animate-bob-b rounded-2xl border-2 border-[#10B981] bg-[#10B981]/14 px-3.5 py-2 text-center font-mono text-[10px] font-bold uppercase leading-tight tracking-widest text-[#047857]">
              60S · SCIENCE · IIT
              <br />
              ATP · DSGP · REEL
            </div>
          </div>

          {/* Photo Bubble 2: Sunlit campus studio filming */}
          <div
            style={layerStyle(15, '7deg')}
            className="pointer-events-none absolute right-[2%] top-[16%] z-20 sm:right-[7%] md:right-[10%]"
          >
            <div className="animate-bob-c sticker-photo h-[80px] w-[104px] overflow-hidden sm:h-[104px] sm:w-[138px]">
              <img
                src={PHOTO_FILMING}
                alt="Smartphone creator rig filming a biomedical hardware build in a sunlit studio"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Orchid-purple playful text sticker echoing the EMBS logo accent */}
          <div
            style={layerStyle(22, '-5deg')}
            className="pointer-events-none absolute right-[6%] top-[48%] z-20 hidden sm:block md:right-[13%]"
          >
            <div className="animate-bob-a rounded-full border-2 border-white bg-[#8B3D96] px-4 py-1.5 text-[12px] font-black uppercase tracking-wide text-white shadow-lg">
              ON CAMERA IN 60S!
            </div>
          </div>

          {/* Large glossy emerald heart */}
          <div
            style={layerStyle(20, '14deg')}
            className="pointer-events-none absolute right-[4%] top-[2%] z-10 hidden lg:block"
          >
            <div className="animate-bob-a">
              <GlossyHeartSvg size={58} />
            </div>
          </div>

          {/* Photo Bubble 3: Warm ECG waveform tablet & sketchbook */}
          <div
            style={layerStyle(13, '10deg')}
            className="pointer-events-none absolute bottom-[6%] right-[4%] z-20 sm:right-[9%] md:right-[12%]"
          >
            <div className="animate-bob-b sticker-photo h-[84px] w-[84px] overflow-hidden sm:h-[112px] sm:w-[112px]">
              <img
                src={PHOTO_WAVEFORM}
                alt="Sunny desk with biomedical waveform tablet and engineering sketchbook"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Megaphone / broadcast sticker */}
          <div
            style={layerStyle(24, '-14deg')}
            className="pointer-events-none absolute bottom-[24%] right-[23%] z-10 hidden lg:block"
          >
            <div className="animate-bob-c flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-white bg-[#D1FAE5] shadow-md">
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path
                  d="M6 14.5C6 13.4 6.9 12.5 8 12.5H12L23 7.5V24.5L12 19.5H8C6.9 19.5 6 18.6 6 17.5V14.5Z"
                  fill="#10B981"
                  stroke="#071F15"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M10.5 19.5L12.5 25.5"
                  stroke="#071F15"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* --- CENTRAL FROSTED TILTED IPHONE HOME SCREEN (-8 deg) --- */}
          <div
            style={{
              transform: `translate3d(${(parallax.x * -6).toFixed(1)}px, ${(parallax.y * -6).toFixed(1)}px, 0) rotate(-8deg)`,
              transition: 'transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)',
            }}
            className="frosted-phone relative z-10 h-[345px] w-[224px] rounded-[42px] p-4 sm:h-[395px] sm:w-[254px] sm:p-5"
          >
            {/* Dynamic Island */}
            <div className="mx-auto mb-3.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-bold text-[#071F15]/65">9:41</span>
              <div className="h-[18px] w-[62px] rounded-full bg-[#071F15]/85" />
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#071F15]/50" />
                <span className="h-2.5 w-4 rounded-[3px] border border-[#071F15]/55 bg-[#071F15]/25" />
              </div>
            </div>

            {/* Live 60s of Science Home Screen Widget */}
            <div className="relative mb-4 overflow-hidden rounded-[22px] border-2 border-white/90 bg-white/75 p-2.5 shadow-sm">
              <div className="relative h-[88px] overflow-hidden rounded-[15px] sm:h-[104px]">
                <img
                  src={PHOTO_FILMING}
                  alt="60 Seconds of Science widget preview"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071F15]/80 to-transparent px-2.5 py-1.5">
                  <p className="text-[10px] font-extrabold text-white">60s of Science</p>
                  <p className="text-[8.5px] font-semibold text-[#6EE7B7]">
                    ATP &amp; DSGP · Season Open
                  </p>
                </div>
              </div>
            </div>

            {/* Soft pastel iOS Home Screen icon grid */}
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
              {PHONE_ICONS.map((icon, i) =>
                icon.bg === 'emerald-brand' ? (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <BrandMark size={44} />
                  </div>
                ) : (
                  <div
                    key={i}
                    style={{background: icon.bg}}
                    className="h-[42px] w-[42px] rounded-[11px] border border-white/75 shadow-sm sm:h-[44px] sm:w-[44px]"
                  />
                ),
              )}
            </div>
          </div>

          {/* --- OVERLAPPING TILTED QR CARD (lower right, +7 deg) --- */}
          <a
            href="#submit"
            onMouseEnter={() => setQrHovered(true)}
            onMouseLeave={() => setQrHovered(false)}
            onFocus={() => setQrHovered(true)}
            onBlur={() => setQrHovered(false)}
            aria-label="Scan or click to jump to the 60 Seconds of Science pitch form"
            style={{
              transform: `translate3d(${(parallax.x * 10).toFixed(1)}px, ${(parallax.y * 10).toFixed(1)}px, 0) rotate(7deg)`,
              transition: 'transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)',
            }}
            className="qr-floating-card group absolute bottom-[20px] right-[50%] translate-x-[76%] z-30 flex flex-col items-center p-3 transition-all hover:scale-105 sm:bottom-[30px] sm:translate-x-[112%] sm:p-3.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981]"
          >
            {/* Hover tooltip pill */}
            <span
              className={`pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#071F15] px-3.5 py-1.5 text-[11px] font-bold text-[#F4FBF7] shadow-lg transition-all duration-200 ${
                qrHovered ? 'opacity-100 -translate-y-0.5' : 'opacity-0 translate-y-1'
              }`}
            >
              Click to pitch your 60s project
            </span>

            <div className="relative flex items-center justify-center">
              <QrMatrixSvg />
              <span className="absolute flex h-9 w-9 items-center justify-center rounded-xl bg-[#10B981] text-[#071F15] shadow-sm">
                <Camera className="h-4.5 w-4.5 stroke-[2.4]" aria-hidden="true" />
              </span>
            </div>
            <span className="mt-2 text-[10px] font-extrabold uppercase tracking-wider text-[#071F15]/60">
              PITCH PASS
            </span>
          </a>
        </motion.div>

        {/* --- BELOW THE PHONE: LARGE LOGO LOCKUP + CHAPTER BADGE + TAGLINE + CTA + CHEVRON --- */}
        <motion.div
          initial={{opacity: 0, y: 22}}
          animate={ready ? {opacity: 1, y: 0} : {opacity: 0, y: 22}}
          transition={{duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1]}}
          className="mt-2 flex flex-col items-center text-center sm:mt-3"
        >
          <div className="inline-flex items-center gap-3.5">
            <BrandMark size={52} />
            <h1 className="text-[30px] font-black tracking-tight text-[#071F15] sm:text-[40px]">
              60 Seconds of Science
            </h1>
          </div>

          <div className="mt-3 inline-flex max-w-full items-center gap-3 rounded-2xl border border-[#10B981]/22 bg-white/75 px-4 py-2 shadow-[0_10px_28px_-14px_rgba(7,31,21,0.16)] backdrop-blur-md sm:px-5 sm:py-2.5">
            <span className="hidden text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#047857] sm:inline whitespace-nowrap">
              Presented by
            </span>
            <span className="hidden h-5 w-px bg-[#071F15]/12 sm:block" aria-hidden="true" />
            <img
              src="/logos/IEEE_EMBS_WIDE_BLACK_TRANSPARENT.png"
              alt="IEEE EMBS Student Branch Chapter at Informatics Institute of Technology"
              className="h-7 w-auto object-contain sm:h-8"
            />
          </div>

          <p className="mt-3 max-w-xl text-[17px] font-semibold leading-snug text-[#071F15]/58 sm:text-[20px]">
            Your ATP &amp; DSGP builds are moving in... to everyone&apos;s feed.
          </p>

          <p className="mt-2 max-w-lg text-[14.5px] font-medium leading-relaxed text-[#071F15]/68">
            An editorial reel series by <strong className="font-bold text-[#071F15]">IEEE EMBS IIT</strong>{' '}
            turning student prototypes and data science builds into punchy, studio-filmed
            60-second spotlights.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#submit"
              className="inline-flex h-[48px] items-center gap-2 rounded-[19px] bg-[#10B981] px-7 text-[15px] font-extrabold text-[#071F15] shadow-[0_12px_26px_-10px_rgba(16,185,129,0.68)] transition-all hover:-translate-y-0.5 hover:bg-[#0EA572] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#071F15]"
            >
              <span>Pitch Your Project</span>
              <ArrowRight className="h-4 w-4 stroke-[2.6]" aria-hidden="true" />
            </a>
            <a
              href="#tracks"
              className="inline-flex h-[48px] items-center justify-center rounded-[19px] bg-[#071F15]/10 px-6 text-[15px] font-bold text-[#071F15] transition-colors hover:bg-[#071F15]/16"
            >
              Explore Tracks
            </a>
          </div>

          <a
            href="#tracks"
            aria-label="Scroll down to explore tracks"
            className="animate-chevron mt-8 inline-flex h-10 w-10 items-center justify-center rounded-full text-[#071F15]/45 transition-colors hover:text-[#071F15]"
          >
            <ChevronDown className="h-6 w-6 stroke-[2.4]" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
