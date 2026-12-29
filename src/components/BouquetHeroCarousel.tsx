import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import {
  BOUQUET_SLIDES,
  formatKes,
  type BouquetSlide,
} from '../data/catalog';
import { trackEvent } from '../lib/analytics';

interface BouquetHeroCarouselProps {
  onSlideChange: (slide: BouquetSlide) => void;
  onAddSlideBouquet: (slide: BouquetSlide) => void;
}

const PETAL_SEEDS = [
  { left: '8%', size: 12, dur: '13s', delay: '0s', drift: '42px', spin: '240deg' },
  { left: '22%', size: 9, dur: '15s', delay: '3.2s', drift: '-30px', spin: '190deg' },
  { left: '34%', size: 11, dur: '12s', delay: '6.1s', drift: '28px', spin: '280deg' },
  { left: '66%', size: 10, dur: '14s', delay: '1.8s', drift: '-38px', spin: '215deg' },
  { left: '78%', size: 14, dur: '16s', delay: '4.5s', drift: '36px', spin: '260deg' },
  { left: '91%', size: 9, dur: '11.5s', delay: '2.4s', drift: '-24px', spin: '175deg' },
  { left: '15%', size: 8, dur: '17s', delay: '7.4s', drift: '32px', spin: '310deg' },
  { left: '84%', size: 11, dur: '14.5s', delay: '8.2s', drift: '-44px', spin: '220deg' },
];

export function BouquetHeroCarousel({
  onSlideChange,
  onAddSlideBouquet,
}: BouquetHeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const slide = BOUQUET_SLIDES[activeIndex];

  useEffect(() => {
    onSlideChange(slide);
  }, [slide, onSlideChange]);

  const trackSlide = useCallback((idx: number) => {
    const target = BOUQUET_SLIDES[idx];
    if (!target) return;
    void trackEvent({
      eventType: 'bouquet_view',
      itemLabel: target.kicker,
      itemCategory: 'bouquet',
      valueKes: target.price,
    });
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((i) => {
      const next = (i - 1 + BOUQUET_SLIDES.length) % BOUQUET_SLIDES.length;
      trackSlide(next);
      return next;
    });
  }, [trackSlide]);

  const goNext = useCallback(() => {
    setActiveIndex((i) => {
      const next = (i + 1) % BOUQUET_SLIDES.length;
      trackSlide(next);
      return next;
    });
  }, [trackSlide]);

  // Gentle auto-advance (never emits analytics writes), pauses on hover/focus/reduced motion
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (paused || reduced) return;
    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % BOUQUET_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (window.scrollY > window.innerHeight * 0.65) return;
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goPrev, goNext]);

  // Subtle GPU mouse parallax on the bouquet stage
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!stageRef.current) return;
    const x = (e.clientX / window.innerWidth - 0.5) * 14;
    const y = (e.clientY / window.innerHeight - 0.5) * 10;
    stageRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };

  const handlePointerLeave = () => {
    setPaused(false);
    if (stageRef.current) {
      stageRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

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

  const textPrimary = slide.isLight ? '#231419' : '#FAF5F1';
  const textSecondary = slide.isLight ? 'rgba(35, 20, 25, 0.78)' : 'rgba(250, 245, 241, 0.80)';
  const ruleColor = slide.isLight ? 'rgba(35, 20, 25, 0.2)' : 'rgba(250, 245, 241, 0.22)';
  const controlBorder = slide.isLight ? 'rgba(35, 20, 25, 0.28)' : 'rgba(250, 245, 241, 0.32)';

  return (
    <section
      aria-label="Signature satin ribbon flower bouquet showcase"
      onMouseEnter={() => setPaused(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden pt-28 pb-8 transition-colors duration-700 ease-out sm:pt-24"
      style={{
        backgroundColor: slide.bgHex,
        backgroundImage: `radial-gradient(ellipse 68% 66% at 50% 48%, ${slide.bgHex} 0%, ${slide.bgEdgeHex} 100%)`,
        color: textPrimary,
      }}
    >
      {/* Subtle drifting satin petals matching the active bouquet */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {PETAL_SEEDS.map((p, idx) => (
          <span
            key={idx}
            className="hero-petal absolute -top-6 rounded-full"
            style={
              {
                left: p.left,
                width: `${p.size}px`,
                height: `${Math.round(p.size * 0.72)}px`,
                backgroundColor: slide.petalColor,
                borderRadius: '65% 35% 60% 40% / 55% 45% 55% 45%',
                boxShadow: 'inset -1px -1px 3px rgba(0,0,0,0.12)',
                '--dur': p.dur,
                '--delay': p.delay,
                '--drift-x': p.drift,
                '--spin': p.spin,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Main 3-Column Editorial Stage */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-6 px-5 sm:px-8 lg:grid-cols-12 lg:gap-4 lg:px-12">
        {/* Left: Bold Serif + Italic Headline & Immediate Pricing CTA */}
        <div
          key={`copy-${slide.id}`}
          className="slide-copy-in order-2 flex flex-col justify-center lg:order-1 lg:col-span-4"
        >
          <p
            className="text-xs font-semibold tracking-[0.18em] uppercase"
            style={{ color: slide.accentHex }}
          >
            {slide.indexLabel} · {slide.kicker}
          </p>

          <h1
            className="font-display mt-3 text-[clamp(2.9rem,5.4vw,4.9rem)] font-semibold leading-[0.94] tracking-[-0.02em]"
            style={{ textWrap: 'balance', color: textPrimary }}
          >
            {slide.headlineTop}
            <br />
            <span className="italic font-normal" style={{ color: slide.accentHex }}>
              {slide.headlineItalic}
            </span>
          </h1>

          <p
            className="mt-4 max-w-sm text-sm leading-relaxed sm:text-[15px]"
            style={{ color: textSecondary }}
          >
            {slide.description}
          </p>

          <div
            className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-y py-3 text-sm tabular-nums"
            style={{ borderColor: ruleColor }}
          >
            <span className="font-display text-3xl font-bold" style={{ color: textPrimary }}>
              {formatKes(slide.price)}
            </span>
            <span style={{ color: textSecondary }}>
              Room setups from <strong style={{ color: textPrimary }}>KES 2,500</strong>
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onAddSlideBouquet(slide)}
              className="inline-flex h-11 items-center gap-2 rounded-full px-6 text-xs font-bold tracking-wide transition-transform duration-150 hover:scale-[1.03]"
              style={{
                backgroundColor: slide.buttonBg,
                color: slide.buttonText,
              }}
            >
              <Plus className="h-4 w-4" />
              Add {slide.size}-Flower Bouquet
            </button>
            <a
              href="#packages"
              className="inline-flex h-11 items-center rounded-full border px-5 text-xs font-semibold transition-opacity hover:opacity-75"
              style={{ borderColor: controlBorder, color: textPrimary }}
            >
              See Room Packages
            </a>
          </div>
        </div>

        {/* Center: Seamless Studio Bouquet Hero Image */}
        <div className="order-1 flex items-center justify-center lg:order-2 lg:col-span-5">
          <div
            ref={stageRef}
            className="relative flex w-full max-w-[340px] items-center justify-center transition-transform duration-300 ease-out sm:max-w-[400px] lg:max-w-[470px]"
            style={{ willChange: 'transform' }}
          >
            <div className="hero-bouquet-float relative aspect-[3/4] w-full">
              {BOUQUET_SLIDES.map((s, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <img
                    key={s.id}
                    src={s.image}
                    alt={s.imageAlt}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding={idx === 0 ? 'sync' : 'async'}
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 h-full w-full object-contain transition-all duration-700 ease-out ${
                      isActive
                        ? 'scale-100 opacity-100'
                        : 'pointer-events-none scale-95 opacity-0'
                    }`}
                    style={{
                      WebkitMaskImage:
                        'radial-gradient(ellipse 76% 84% at 50% 50%, #000 66%, transparent 100%)',
                      maskImage:
                        'radial-gradient(ellipse 76% 84% at 50% 50%, #000 66%, transparent 100%)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Quiet Artisan Spec & Direct Bouquet Selector */}
        <div
          key={`spec-${slide.id}`}
          className="slide-copy-in order-3 hidden flex-col items-end justify-center text-right lg:col-span-3 lg:flex"
        >
          <p
            className="text-[11px] font-semibold tracking-[0.18em] uppercase"
            style={{ color: slide.accentHex }}
          >
            {slide.specLabel}
          </p>
          <p
            className="font-display mt-2 text-2xl font-medium leading-snug"
            style={{ color: textPrimary }}
          >
            {slide.specValue}
          </p>
          <div
            className="mt-5 w-48 border-t pt-4 text-xs leading-relaxed"
            style={{ borderColor: ruleColor, color: textSecondary }}
          >
            <p className="font-semibold" style={{ color: textPrimary }}>
              Add-on finishing touches
            </p>
            <p className="mt-1 tabular-nums">
              Glitters +50 · Butterflies +50
              <br />
              Note Ribbon +50 · Card +100
            </p>
          </div>
          <a
            href="#bouquets"
            className="mt-5 text-xs font-semibold underline underline-offset-4 transition-opacity hover:opacity-75"
            style={{ color: slide.accentHex }}
          >
            Customize size &amp; extras
          </a>
        </div>
      </div>

      {/* Bottom Carousel Control Bar */}
      <div className="relative z-10 mx-auto mt-6 flex w-full max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        {/* Left: Slide Index & Progress Bars */}
        <div className="flex items-center gap-3">
          <span className="font-display text-sm font-semibold tabular-nums" style={{ color: textPrimary }}>
            {slide.indexLabel} / 0{BOUQUET_SLIDES.length}
          </span>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Bouquet slides">
            {BOUQUET_SLIDES.map((s, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show ${s.kicker}`}
                  onClick={() => {
                    setActiveIndex(idx);
                    trackSlide(idx);
                  }}
                  className="h-1.5 rounded-full transition-all duration-300"
                  style={{
                    width: active ? '28px' : '8px',
                    backgroundColor: active ? slide.accentHex : controlBorder,
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Center: Circular Prev / Next Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous bouquet"
            className="flex h-10 w-10 items-center justify-center rounded-full border transition-transform duration-150 hover:scale-105"
            style={{ borderColor: controlBorder, color: textPrimary }}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next bouquet"
            className="flex h-10 w-10 items-center justify-center rounded-full border transition-transform duration-150 hover:scale-105"
            style={{ borderColor: controlBorder, color: textPrimary }}
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Right: Scroll Cue */}
        <a
          href="#setup"
          className="scroll-cue hidden items-center gap-2 whitespace-nowrap text-[11px] font-semibold tracking-[0.16em] uppercase transition-opacity hover:opacity-75 sm:inline-flex"
          style={{ color: textSecondary }}
        >
          <span>Scroll to reveal</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
