import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Maximize2, Plus } from 'lucide-react';
import {
  formatKes,
  ROOM_SLIDES,
  THEMES,
  type PackageId,
  type RoomDecorSlide,
  type ThemeId,
} from '../data/catalog';
import { trackEvent } from '../lib/analytics';

interface RoomDecorCarouselProps {
  themeId: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  onBookPackage: (packageId: PackageId, roomTitle: string) => void;
  onOpenLightbox: (img: { src: string; title: string; caption: string }) => void;
}

export function RoomDecorCarousel({
  themeId,
  onSelectTheme,
  onBookPackage,
  onOpenLightbox,
}: RoomDecorCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const slide: RoomDecorSlide = ROOM_SLIDES[activeIndex];
  const activeThemeObj = THEMES.find((t) => t.id === themeId) ?? THEMES[0];

  const THEME_VISUALS: Record<ThemeId, { bg: string; edge: string; glow: string; accent: string }> = {
    champagne_ivory: {
      bg: '#312014',
      edge: '#191009',
      glow: 'rgba(232, 190, 128, 0.28)',
      accent: '#F0D4A8',
    },
    black_pink: {
      bg: '#2C1322',
      edge: '#140910',
      glow: 'rgba(235, 116, 176, 0.28)',
      accent: '#F3B4D2',
    },
    crimson_noir: {
      bg: '#281018',
      edge: '#12060B',
      glow: 'rgba(186, 42, 74, 0.30)',
      accent: '#F2B8C2',
    },
    royal_navy: {
      bg: '#14263C',
      edge: '#0B1624',
      glow: 'rgba(122, 167, 214, 0.28)',
      accent: '#C6DDF5',
    },
  };

  const visual = THEME_VISUALS[themeId];

  const selectSlide = useCallback(
    (idx: number) => {
      const normalized = (idx + ROOM_SLIDES.length) % ROOM_SLIDES.length;
      const target = ROOM_SLIDES[normalized];
      setActiveIndex(normalized);
      onSelectTheme(target.themeId);
      void trackEvent({
        eventType: 'room_view',
        itemLabel: `${target.shortLabel} Room`,
        itemCategory: 'room',
        valueKes: target.price,
        themeId: target.themeId,
      });
    },
    [onSelectTheme],
  );

  const handlePaletteClick = useCallback(
    (nextTheme: ThemeId) => {
      onSelectTheme(nextTheme);
      const matchingIdx = ROOM_SLIDES.findIndex((s) => s.themeId === nextTheme);
      if (matchingIdx !== -1 && ROOM_SLIDES[activeIndex].themeId !== nextTheme) {
        setActiveIndex(matchingIdx);
        const target = ROOM_SLIDES[matchingIdx];
        void trackEvent({
          eventType: 'room_view',
          itemLabel: `${target.shortLabel} Room`,
          itemCategory: 'room',
          valueKes: target.price,
          themeId: nextTheme,
        });
      }
    },
    [activeIndex, onSelectTheme],
  );

  const goPrev = useCallback(() => selectSlide(activeIndex - 1), [activeIndex, selectSlide]);
  const goNext = useCallback(() => selectSlide(activeIndex + 1), [activeIndex, selectSlide]);

  // Subtle auto-advance, pauses on hover/interaction/reduced motion
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (paused || reduced) return;
    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % ROOM_SLIDES.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 48) {
      if (delta > 0) goPrev();
      else goNext();
    }
  };

  return (
    <section
      id="setup"
      ref={sectionRef}
      aria-label="Room decor mood showcase carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex min-h-[92svh] flex-col justify-between overflow-hidden px-5 py-20 text-[#FCF7F2] transition-colors duration-700 ease-out sm:px-8 sm:py-24 lg:px-12"
      style={{
        backgroundColor: visual.bg,
        backgroundImage: `radial-gradient(ellipse 68% 62% at 72% 48%, ${visual.glow} 0%, rgba(0,0,0,0) 68%), radial-gradient(ellipse 90% 80% at 50% 50%, ${visual.bg} 0%, ${visual.edge} 100%)`,
      }}
    >
      <div className="relative z-10 mx-auto w-full max-w-[1440px]">
        {/* Quiet Section Intro + Slide Counter */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#FCF7F2]/14 pb-5">
          <div className="flex items-center gap-4">
            <span
              className="text-xs font-semibold tracking-[0.18em] uppercase"
              style={{ color: visual.accent }}
            >
              Room Decor Lookbook
            </span>
            <span className="hidden text-xs text-[#FCF7F2]/40 sm:inline">·</span>
            <span className="hidden text-xs text-[#FCF7F2]/70 sm:inline">
              Explore 5 signature room moods styled around the bed
            </span>
          </div>
          <span className="font-display text-sm font-semibold tabular-nums text-[#FCF7F2]">
            {slide.indexLabel} / 0{ROOM_SLIDES.length}
          </span>
        </div>

        {/* Main 2-Column Editorial Stage */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: Bold Serif + Italic Editorial Copy + Package Price + Palette Swatches */}
          <div
            key={`room-copy-${slide.id}`}
            className="slide-copy-in order-2 flex flex-col justify-center lg:order-1 lg:col-span-5"
          >
            <p
              className="text-xs font-semibold tracking-[0.18em] uppercase"
              style={{ color: slide.accentHex }}
            >
              {slide.kicker}
            </p>

            <h2
              className="font-display mt-3 text-[clamp(2.6rem,4.9vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.02em] text-[#FCF7F2]"
              style={{ textWrap: 'balance' }}
            >
              {slide.headlineTop}
              <br />
              <span className="italic font-normal" style={{ color: slide.accentHex }}>
                {slide.headlineItalic}
              </span>
            </h2>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#FCF7F2]/80 sm:text-[15px]">
              {slide.description}
            </p>

            {/* Concise 3-line Inclusion Spec */}
            <ul className="mt-5 space-y-2 border-y border-[#FCF7F2]/14 py-4 text-sm text-[#FCF7F2]/90">
              {slide.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0" style={{ color: slide.accentHex }} />
                  <span>{h}</span>
                </li>
              ))}
            </ul>

            {/* Direct Price & Booking CTA */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div>
                <p className="text-[11px] font-medium text-[#FCF7F2]/60">Starts with</p>
                <p className="font-display text-3xl font-bold tabular-nums text-[#FCF7F2]">
                  {formatKes(slide.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onBookPackage(slide.packageId, slide.shortLabel)}
                className="inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-bold text-[#1A1014] transition-transform duration-150 hover:scale-[1.03]"
                style={{ backgroundColor: slide.accentHex }}
              >
                <Plus className="h-4 w-4" />
                Book This Look
              </button>
              <a
                href="#packages"
                className="text-xs font-semibold underline underline-offset-4 transition-opacity hover:opacity-75"
                style={{ color: slide.accentHex }}
              >
                Compare tiers
              </a>
            </div>

            {/* Live Balloon Palette Switcher (Updates Room Mood, Glossy Orbs & WebGL Balloons!) */}
            <div className="mt-7 border-t border-[#FCF7F2]/12 pt-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#FCF7F2]/70 uppercase">
                  Swap balloon colours (live preview)
                </p>
                {/* Live glossy balloon swatch pair mirroring active palette */}
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span
                    className="h-5 w-4 rounded-full transition-colors duration-500"
                    style={{
                      background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.6) 0%, ${activeThemeObj.primarySwatch} 45%, #000 100%)`,
                      boxShadow: '0 4px 10px rgba(0,0,0,0.45)',
                    }}
                  />
                  <span
                    className="-ml-2 h-6 w-5 rounded-full transition-colors duration-500"
                    style={{
                      background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.72) 0%, ${activeThemeObj.secondarySwatch} 50%, ${activeThemeObj.primarySwatch} 100%)`,
                      boxShadow: '0 6px 14px rgba(0,0,0,0.5)',
                    }}
                  />
                  <span className="ml-1 text-[11px] font-semibold text-[#FCF7F2]/85">
                    {activeThemeObj.name}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {THEMES.map((t) => {
                  const selected = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handlePaletteClick(t.id)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] font-semibold transition-all duration-200 ${
                        selected
                          ? 'scale-[1.03] border-[#FCF7F2] bg-[#FCF7F2] text-[#1C1116] shadow-lg'
                          : 'border-[#FCF7F2]/24 bg-transparent text-[#FCF7F2]/88 hover:border-[#FCF7F2]/60'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                        style={{
                          background: `linear-gradient(135deg, ${t.primarySwatch} 48%, ${t.secondarySwatch} 52%)`,
                        }}
                      />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Expansive Editorial Room Setup Photography */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-[#0E090B] shadow-[0_36px_90px_-24px_rgba(0,0,0,0.75)] ring-1 ring-[#FCF7F2]/14">
              {ROOM_SLIDES.map((s, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <img
                    key={s.id}
                    src={s.image}
                    alt={s.imageAlt}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-700 ease-out ${
                      isActive
                        ? 'scale-100 opacity-100 group-hover:scale-[1.03]'
                        : 'pointer-events-none scale-105 opacity-0'
                    }`}
                  />
                );
              })}

              {/* Bottom subtle scrim for clean controls */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
                style={{
                  background: 'linear-gradient(to top, rgba(12, 8, 10, 0.72), transparent)',
                }}
              />

              <button
                type="button"
                onClick={() =>
                  onOpenLightbox({
                    src: slide.image,
                    title: `${slide.shortLabel} — ${slide.kicker}`,
                    caption: slide.description,
                  })
                }
                className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-[#140B10]/90 px-4 py-2 text-xs font-semibold text-[#FCF7F2] transition-colors hover:bg-[#85213C]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                View full room
              </button>

              {/* Slide Prev / Next Arrows */}
              <div className="absolute bottom-4 left-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous room mood"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FCF7F2]/35 bg-[#140B10]/70 text-[#FCF7F2] transition-colors hover:border-[#FCF7F2] hover:bg-[#140B10]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next room mood"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FCF7F2]/35 bg-[#140B10]/70 text-[#FCF7F2] transition-colors hover:border-[#FCF7F2] hover:bg-[#140B10]"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Thumbnail Mood Selector Strip */}
            <div className="no-scrollbar mt-4 grid grid-cols-5 gap-2.5">
              {ROOM_SLIDES.map((s, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectSlide(idx)}
                    className={`group flex flex-col gap-1.5 text-left transition-opacity ${
                      active ? 'opacity-100' : 'opacity-58 hover:opacity-90'
                    }`}
                  >
                    <div
                      className={`aspect-[4/3] w-full overflow-hidden rounded-xl border transition-all ${
                        active
                          ? 'scale-[1.02] border-[#F0D4A8] ring-1 ring-[#F0D4A8]/50'
                          : 'border-[#FCF7F2]/15'
                      }`}
                    >
                      <img
                        src={s.image}
                        alt={s.shortLabel}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="hidden items-baseline justify-between gap-1 px-0.5 sm:flex">
                      <span className="truncate text-[11px] font-semibold text-[#FCF7F2]">
                        {s.shortLabel}
                      </span>
                      <span className="shrink-0 text-[10px] tabular-nums text-[#FCF7F2]/60">
                        {formatKes(s.price).replace('KES ', '')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
