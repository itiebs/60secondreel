import {useEffect, useState} from 'react';
import {motion, AnimatePresence} from 'motion/react';

interface PreloaderProps {
  onRevealStart: () => void;
  onFinish: () => void;
}

const SPRING_POP = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 22,
  mass: 0.72,
};

export function Preloader({onRevealStart, onFinish}: PreloaderProps) {
  const [exiting, setExiting] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onRevealStart();
      setVisible(false);
      onFinish();
      return;
    }

    const revealTimer = window.setTimeout(() => {
      setExiting(true);
      onRevealStart();
    }, 1150);

    const unmountTimer = window.setTimeout(() => {
      setVisible(false);
      onFinish();
    }, 1680);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [onRevealStart, onFinish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{opacity: 1}}
          animate={
            exiting
              ? {opacity: 0, transition: {duration: 0.48, ease: [0.22, 1, 0.36, 1]}}
              : {opacity: 1}
          }
          className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#F4FBF7] px-6 ${
            exiting ? 'pointer-events-none' : ''
          }`}
          style={{
            backgroundImage:
              'radial-gradient(ellipse 82% 46% at 50% -4%, rgba(16, 185, 129, 0.25) 0%, rgba(52, 211, 153, 0.1) 44%, rgba(244, 251, 247, 0) 76%)',
          }}
        >
          <motion.div
            animate={
              exiting
                ? {
                    scale: 1.09,
                    opacity: 0,
                    filter: 'blur(10px)',
                    transition: {duration: 0.46, ease: [0.22, 1, 0.36, 1]},
                  }
                : {scale: 1, opacity: 1, filter: 'blur(0px)'}
            }
            className="relative flex flex-col items-center justify-center text-center select-none"
          >
            {/* Playful floating official chapter logo pill popping alongside the stack */}
            <motion.div
              initial={{opacity: 0, scale: 0.4, rotate: -18}}
              animate={{opacity: 1, scale: 1, rotate: -8}}
              transition={{...SPRING_POP, delay: 0.62}}
              className="mb-4 inline-flex items-center justify-center rounded-2xl border-2 border-[#071F15] bg-[#10B981] px-4 py-2 shadow-md"
            >
              <img
                src="/logos/IEEE_EMBS_BLACK_TRANSPARENT.png"
                alt="IEEE EMBS IIT"
                className="h-6 w-auto object-contain sm:h-7"
              />
            </motion.div>

            {/* Stacked chunky rounded wordmark echoing Locket's "BEST / FRIENDS / FIRST" */}
            <div className="flex flex-col items-center font-black uppercase tracking-[-0.035em] text-[#071F15]">
              <motion.span
                initial={{opacity: 0, scale: 0.52, y: 18, rotate: -8}}
                animate={{opacity: 1, scale: 1, y: 0, rotate: -3.5}}
                transition={{...SPRING_POP, delay: 0.06}}
                className="block text-[clamp(3.6rem,13vw,6.8rem)] leading-[0.86]"
              >
                60
              </motion.span>

              <motion.span
                initial={{opacity: 0, scale: 0.52, y: 18, rotate: 6}}
                animate={{opacity: 1, scale: 1, y: 0, rotate: 2.5}}
                transition={{...SPRING_POP, delay: 0.28}}
                className="block text-[clamp(2.6rem,9.5vw,5.2rem)] leading-[0.88]"
              >
                SECONDS OF
              </motion.span>

              <motion.span
                initial={{opacity: 0, scale: 0.52, y: 18, rotate: -6}}
                animate={{opacity: 1, scale: 1, y: 0, rotate: -2}}
                transition={{...SPRING_POP, delay: 0.5}}
                className="block text-[clamp(3.1rem,11.5vw,6.1rem)] leading-[0.88]"
              >
                SCIENCE
              </motion.span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
