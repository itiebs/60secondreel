import {useEffect, useState} from 'react';
import {Shield} from 'lucide-react';
import {BrandMark} from './BrandMark';
import type {SiteSettings} from '../lib/portalLogic';

interface NavbarProps {
  mode: 'public' | 'admin';
  settings: SiteSettings;
  onOpenAdmin: () => void;
  onReturnPublic: () => void;
}

export function Navbar({mode, settings, onOpenAdmin, onReturnPublic}: NavbarProps) {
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
        {/* Left: Golden squircle + 60s of Science */}
        <a
          href="#top"
          onClick={(e) => {
            if (mode === 'admin') {
              e.preventDefault();
              onReturnPublic();
            }
          }}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFB800] rounded-xl"
        >
          <BrandMark size={34} />
          <span className="text-[18px] font-extrabold tracking-tight text-[#1A1200]">
            IEEE EMBS IIT
          </span>
        </a>

        {/* Centre: Soft 14px muted links */}
        {mode === 'public' ? (
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[14px] font-semibold text-[#1A1200]/55"
          >
            <a
              href="#tracks"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1A1200]"
            >
              Tracks
            </a>
            <a
              href="#about"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1A1200]"
            >
              About
            </a>
            <a
              href="#how-it-works"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#1A1200]"
            >
              How It Works
            </a>
            {settings.showFeaturedArchive && (
              <a
                href="#archive"
                className="whitespace-nowrap shrink-0 text-[#B87D00] transition-colors hover:text-[#1A1200]"
              >
                Featured Archive
              </a>
            )}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors hover:text-[#1A1200] cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5 text-[#D08F00]" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </nav>
        ) : (
          <nav
            aria-label="Admin navigation"
            className="hidden md:flex items-center gap-4 text-[14px] font-bold text-[#1A1200]/65"
          >
            <span>Chapter Admin Portal</span>
          </nav>
        )}

        {/* Right: Soft pill action (38px tall) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {mode === 'public' ? (
            <>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="md:hidden inline-flex h-[38px] items-center gap-1.5 rounded-full bg-[#1A1200]/8 px-3.5 text-[13px] font-bold text-[#1A1200] whitespace-nowrap shrink-0 transition-colors hover:bg-[#1A1200]/14 cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5 text-[#D08F00]" aria-hidden="true" />
                <span>Admin</span>
              </button>
              <a
                href="#submit"
                className="inline-flex h-[38px] items-center justify-center rounded-full bg-[#1A1200]/10 px-5 text-[14px] font-bold text-[#1A1200] whitespace-nowrap shrink-0 transition-all hover:bg-[#FFB800] hover:shadow-[0_8px_20px_-6px_rgba(255,184,0,0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB800]"
              >
                Submit Pitch
              </a>
            </>
          ) : (
            <button
              type="button"
              onClick={onReturnPublic}
              className="inline-flex h-[38px] items-center justify-center rounded-full bg-[#1A1200]/10 px-5 text-[14px] font-bold text-[#1A1200] whitespace-nowrap shrink-0 transition-all hover:bg-[#FFB800] cursor-pointer"
            >
              Back to Site
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
