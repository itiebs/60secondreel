import {motion} from 'motion/react';

function Atp3DArt() {
  return (
    <svg width="78" height="78" viewBox="0 0 84 84" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="atpEmerald" x1="12" y1="8" x2="72" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      {/* Chunky 3D forest-ink hardware chip block */}
      <rect x="10" y="18" width="44" height="44" rx="14" fill="#071F15" />
      <rect x="20" y="28" width="24" height="24" rx="6" stroke="#10B981" strokeWidth="3.2" />
      <circle cx="32" cy="40" r="4.5" fill="#10B981" />
      {/* Pins */}
      <path
        d="M24 12V18M32 12V18M40 12V18M24 62V68M32 62V68M40 62V68"
        stroke="#071F15"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Overlapping glossy emerald heart badge */}
      <circle cx="58" cy="54" r="18" fill="url(#atpEmerald)" stroke="#F4FBF7" strokeWidth="3" />
      <path
        d="M58 62.5C57.6 62.5 57.2 62.3 56.9 62C53 58.8 50 56 50 52C50 49.2 52.2 47.2 54.8 47.2C56.3 47.2 57.4 47.9 58 49C58.6 47.9 59.7 47.2 61.2 47.2C63.8 47.2 66 49.2 66 52C66 56 63 58.8 59.1 62C58.8 62.3 58.4 62.5 58 62.5Z"
        fill="#071F15"
      />
    </svg>
  );
}

function Dsgp3DArt() {
  return (
    <svg width="78" height="78" viewBox="0 0 84 84" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="dsgpEmerald" x1="30" y1="14" x2="72" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      {/* Chunky dark data node figure */}
      <circle cx="27" cy="26" r="11" fill="#071F15" />
      <path d="M12 61C12 49.5 18.5 43 27 43C35.5 43 42 49.5 42 61V65H12V61Z" fill="#071F15" />
      {/* Overlapping emerald shield with waveform */}
      <path
        d="M55 18L73 25V44C73 56.5 65.2 65.2 55 69.5C44.8 65.2 37 56.5 37 44V25L55 18Z"
        fill="url(#dsgpEmerald)"
        stroke="#F4FBF7"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M44 44H49L52 36L56.5 50L60 41L62.5 44H66"
        stroke="#071F15"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Shoot3DArt() {
  return (
    <svg width="78" height="78" viewBox="0 0 84 84" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="camEmerald" x1="12" y1="18" x2="66" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      {/* Emerald cinema camera body */}
      <rect x="10" y="26" width="46" height="36" rx="12" fill="url(#camEmerald)" />
      {/* Forest-ink matte box lens */}
      <path
        d="M54 34L72 25V63L54 54V34Z"
        fill="#071F15"
        stroke="#F4FBF7"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Lens ring & rec indicator */}
      <circle cx="31" cy="44" r="10.5" fill="#071F15" />
      <circle cx="31" cy="44" r="4.5" fill="#F4FBF7" />
      <circle cx="46" cy="34" r="3" fill="#FF4D6D" />
    </svg>
  );
}

function Collab3DArt() {
  return (
    <svg width="78" height="78" viewBox="0 0 84 84" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="planeEmerald" x1="14" y1="12" x2="72" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      {/* Chunky 3D emerald paper plane */}
      <path
        d="M11 38.5L71 15L55 68L37 49.5L11 38.5Z"
        fill="url(#planeEmerald)"
        stroke="#071F15"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M71 15L37 49.5L36 65L46 54"
        fill="#071F15"
        stroke="#071F15"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const FEATURE_CARDS = [
  {
    title: 'ATP Track',
    desc: 'Hardware prototypes, wearables, embedded biosensors, and live bench demos built by Applied Technology teams.',
    art: Atp3DArt,
  },
  {
    title: 'DSGP Track',
    desc: 'Medical imaging, clinical NLP, predictive analytics, and real-world software builds from Data Science teams.',
    art: Dsgp3DArt,
  },
  {
    title: '15-Min Shoot',
    desc: 'Bring your prototype or live UI. IEEE EMBS IIT handles lighting, crisp lapel audio, framing, and 60s editing.',
    art: Shoot3DArt,
  },
  {
    title: 'Channel Collab',
    desc: 'Publish across official IEEE EMBS IIT Instagram & LinkedIn channels as a feature or co-authored team collab.',
    art: Collab3DArt,
  },
];

export function FeatureCards() {
  return (
    <section id="tracks" className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-16">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURE_CARDS.map((card, idx) => {
          const Art = card.art;
          return (
            <motion.a
              key={card.title}
              href="#submit"
              initial={{opacity: 0, y: 28}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.25}}
              transition={{
                duration: 0.55,
                delay: idx * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="sunny-card feature-card-hover flex min-h-[296px] flex-col justify-start p-8 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981]"
            >
              <div className="card-3d-art inline-flex h-[78px] w-[78px] items-center justify-start">
                <Art />
              </div>

              <div className="mt-7">
                <h2 className="text-[20px] font-extrabold tracking-tight text-[#071F15]">
                  {card.title}
                </h2>
                <p className="mt-2.5 text-[15px] font-medium leading-relaxed text-[#071F15]/60">
                  {card.desc}
                </p>
              </div>
            </motion.a>
          );
        })}
      </div>
    </section>
  );
}
