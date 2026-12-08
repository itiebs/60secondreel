import {useEffect, useState} from 'react';
import type {SiteSettings} from '../lib/portalLogic';

interface NavbarProps {
  mode: 'public' | 'featured' | 'admin';
  settings: SiteSettings;
  onOpenFeatured: () => void;
  onReturnPublic: () => void;
}

export function Navbar({mode, settings, onOpenFeatured, onReturnPublic}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 18);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, {passive: true});
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled ? 'sunny-nav-scrolled' : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        {/* Left: Official IEEE EMBS IIT chapter logo */}
        <a
          href={mode === 'public' ? '#top' : '/'}
          onClick={(e) => {
            if (mode !== 'public') {
              e.preventDefault();
              onReturnPublic();
            }
          }}
          aria-label="IEEE EMBS IIT — 60 Seconds of Science home"
          className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#10B981] rounded-xl py-1"
        >
          <img
            src="/logos/IEEE_EMBS_BLACK_TRANSPARENT.png"
            alt="IEEE EMBS — Informatics Institute of Technology Student Branch Chapter"
            className="h-9 w-auto object-contain sm:h-10"
          />
        </a>

        {/* Centre: Soft 14px muted links */}
        {mode !== 'admin' ? (
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[14px] font-semibold text-[#071F15]/58"
          >
            <a
              href={mode === 'public' ? '#tracks' : '/#tracks'}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#071F15]"
            >
              Tracks
            </a>
            <a
              href={mode === 'public' ? '#about' : '/#about'}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#071F15]"
            >
              About
            </a>
            <a
              href={mode === 'public' ? '#how-it-works' : '/#how-it-works'}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#071F15]"
            >
              How It Works
            </a>
            {settings.showFeaturedArchive && (
              <a
                href="/featured"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenFeatured();
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#071F15] ${
                  mode === 'featured' ? 'font-extrabold text-[#047857]' : 'text-[#047857]'
                }`}
              >
                Featured Projects
              </a>
            )}
          </nav>
        ) : (
          <nav
            aria-label="Admin navigation"
            className="hidden md:flex items-center gap-4 text-[14px] font-bold text-[#071F15]/65"
          >
            <span>Chapter Admin Portal</span>
          </nav>
        )}

        {/* Right: Soft pill action (38px tall) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {mode === 'public' ? (
            <>
              {settings.showFeaturedArchive && (
                <a
                  href="/featured"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenFeatured();
                  }}
                  className="md:hidden inline-flex h-[38px] items-center justify-center rounded-full bg-[#10B981]/18 px-3.5 text-[13px] font-bold text-[#047857] whitespace-nowrap shrink-0 transition-colors hover:bg-[#10B981] hover:text-[#071F15]"
                >
                  Featured
                </a>
              )}
              <a
                href="#submit"
                className="inline-flex h-[38px] items-center justify-center rounded-full bg-[#071F15]/10 px-5 text-[14px] font-bold text-[#071F15] whitespace-nowrap shrink-0 transition-all hover:bg-[#10B981] hover:shadow-[0_8px_20px_-6px_rgba(16,185,129,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10B981]"
              >
                Submit Pitch
              </a>
            </>
          ) : (
            <button
              type="button"
              onClick={onReturnPublic}
              className="inline-flex h-[38px] items-center justify-center rounded-full bg-[#071F15]/10 px-5 text-[14px] font-bold text-[#071F15] whitespace-nowrap shrink-0 transition-all hover:bg-[#10B981] cursor-pointer"
            >
              Back to Site
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
