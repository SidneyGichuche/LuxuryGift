import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Maximize2,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  BOUQUET_COLORS,
  BOUQUET_EXTRAS,
  BOUQUET_SIZES,
  BOUQUET_SLIDES,
  BUSINESS,
  formatKes,
  GALLERY_ITEMS,
  getBouquetUnitPrice,
  PACKAGES,
  PHOTOS,
  THEMES,
  type BagItem,
  type BouquetColorId,
  type BouquetExtraId,
  type BouquetSize,
  type BouquetSlide,
  type PackageId,
  type ThemeId,
} from './data/catalog';
import { BalloonFlightCanvas } from './components/BalloonFlightCanvas';
import { BouquetHeroCarousel } from './components/BouquetHeroCarousel';
import { RoomDecorCarousel } from './components/RoomDecorCarousel';
import { BoxDrawer } from './components/BoxDrawer';
import { LightboxModal } from './components/LightboxModal';
import { AdminDashboard } from './components/AdminDashboard';
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from './components/SocialIcons';
import { testConnection } from './lib/firebase';
import { trackEvent } from './lib/analytics';

const BAG_STORAGE_KEY = 'luxury_gifting_box_v2';
const PAGEVIEW_FLAG = 'lgd_pv_logged_v1';

const INSTAGRAM_URL = 'https://instagram.com/pribouquets';
const TIKTOK_URL = 'https://tiktok.com/@kayhilda';

function loadBag(): BagItem[] {
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [adminView, setAdminView] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.location.hash === '#admin' : false,
  );
  const [heroSlide, setHeroSlide] = useState<BouquetSlide>(BOUQUET_SLIDES[0]);
  const [themeId, setThemeId] = useState<ThemeId>('champagne_ivory');
  const [bouquetSize, setBouquetSize] = useState<BouquetSize>(10);
  const [bouquetColor, setBouquetColor] = useState<BouquetColorId>('gold_champagne');
  const [bouquetExtras, setBouquetExtras] = useState<BouquetExtraId[]>([
    'glitters',
    'butterflies',
  ]);
  const [bag, setBag] = useState<BagItem[]>(loadBag);
  const [boxOpen, setBoxOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{
    src: string;
    title: string;
    caption: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [badgePopKey, setBadgePopKey] = useState(0);
  const [scrolledHeader, setScrolledHeader] = useState(false);

  const toastTimerRef = useRef<number>(0);

  const activeTheme = useMemo(
    () => THEMES.find((t) => t.id === themeId) ?? THEMES[0],
    [themeId],
  );

  const activeBouquetColor = useMemo(
    () => BOUQUET_COLORS.find((c) => c.id === bouquetColor) ?? BOUQUET_COLORS[0],
    [bouquetColor],
  );

  const activeBouquetImage = useMemo(
    () => activeBouquetColor.imageBySize[bouquetSize] ?? PHOTOS.bouquetCrimson,
    [activeBouquetColor, bouquetSize],
  );

  const bagCount = useMemo(
    () => bag.reduce((sum, item) => sum + item.quantity, 0),
    [bag],
  );

  const bouquetTotal = useMemo(
    () => getBouquetUnitPrice(bouquetSize, bouquetExtras),
    [bouquetSize, bouquetExtras],
  );

  // One-time Firebase connectivity check + session page view analytics
  useEffect(() => {
    void testConnection();
    try {
      if (!window.sessionStorage.getItem(PAGEVIEW_FLAG)) {
        window.sessionStorage.setItem(PAGEVIEW_FLAG, '1');
        void trackEvent({
          eventType: 'page_view',
          itemLabel: 'Storefront Home',
          itemCategory: 'page',
          valueKes: 0,
          themeId: 'champagne_ivory',
        });
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Sync #admin hash for natural back/forward navigation
  useEffect(() => {
    const onHash = () => setAdminView(window.location.hash === '#admin');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage errors
    }
  }, [bag]);

  useEffect(() => {
    let raf = 0;

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setScrolledHeader(window.scrollY > 40);
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const openAdmin = useCallback(() => {
    window.location.hash = '#admin';
    setAdminView(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const closeAdmin = useCallback(() => {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setAdminView(false);
  }, []);

  const addToBag = useCallback(
    (item: Omit<BagItem, 'quantity'>) => {
      setBag((prev) => {
        const existing = prev.find((i) => i.id === item.id);
        if (existing) {
          return prev.map((i) =>
            i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i,
          );
        }
        return [...prev, { ...item, quantity: 1 }];
      });
      setBadgePopKey((k) => k + 1);
      showToast(`Added ${item.title}`);
      void trackEvent({
        eventType: 'add_to_box',
        itemLabel: item.title,
        itemCategory:
          item.kind === 'bundle'
            ? 'bundle'
            : item.kind === 'bouquet'
              ? 'bouquet'
              : 'package',
        valueKes: item.unitPrice,
        themeId,
      });
    },
    [showToast, themeId],
  );

  const handleSelectTheme = useCallback((id: ThemeId) => {
    setThemeId(id);
    const label = THEMES.find((t) => t.id === id)?.name ?? id;
    void trackEvent({
      eventType: 'theme_change',
      itemLabel: label,
      itemCategory: 'theme',
      valueKes: 0,
      themeId: id,
    });
  }, []);

  const handleSlideChange = useCallback((slide: BouquetSlide) => {
    setHeroSlide(slide);
  }, []);

  const handleAddSlideBouquet = useCallback(
    (slide: BouquetSlide) => {
      const colorName =
        BOUQUET_COLORS.find((c) => c.id === slide.colorId)?.name ?? 'Crimson Velvet';
      addToBag({
        id: `hero_bouquet_${slide.id}`,
        kind: 'bouquet',
        title: `${slide.size}-Flower Satin Bouquet`,
        subtitle: `${colorName} · ${slide.kicker}`,
        unitPrice: slide.price,
      });
    },
    [addToBag],
  );

  const handleAddPackage = (id: PackageId) => {
    const pkg = PACKAGES.find((p) => p.id === id);
    if (!pkg) return;
    addToBag({
      id: `pkg_${pkg.id}_${themeId}`,
      kind: 'package',
      title: `${pkg.name} Package`,
      subtitle: `${pkg.balloonCount} balloons · ${pkg.candleCount} LED candles · ${activeTheme.name}`,
      unitPrice: pkg.price,
    });
  };

  const handleAddBundle = (pkgId: PackageId, bSize: BouquetSize) => {
    const pkg = PACKAGES.find((p) => p.id === pkgId);
    const bRow = BOUQUET_SIZES.find((b) => b.size === bSize);
    if (!pkg || !bRow) return;
    addToBag({
      id: `bundle_${pkg.id}_${bSize}_${themeId}`,
      kind: 'bundle',
      title: `${pkg.name} + ${bSize}-Flower Bouquet`,
      subtitle: `${pkg.balloonCount} balloons · ${activeTheme.name} · Paired surprise bundle`,
      unitPrice: pkg.price + bRow.price,
    });
  };

  const handleAddBouquet = () => {
    const extraLabels = bouquetExtras
      .map((eid) => BOUQUET_EXTRAS.find((e) => e.id === eid)?.name)
      .filter(Boolean)
      .join(', ');
    const key = [...bouquetExtras].sort().join('_') || 'standard';
    addToBag({
      id: `bouquet_${bouquetSize}_${bouquetColor}_${key}`,
      kind: 'bouquet',
      title: `${bouquetSize}-Flower Satin Bouquet`,
      subtitle: `${activeBouquetColor.name}${extraLabels ? ` · ${extraLabels}` : ' · Standard wrap'}`,
      unitPrice: bouquetTotal,
    });
  };

  const handleToggleExtra = (id: BouquetExtraId) => {
    setBouquetExtras((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setBag((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target && delta < 0 && target.quantity + delta <= 0) {
        void trackEvent({
          eventType: 'remove_from_box',
          itemLabel: target.title,
          itemCategory: 'box',
          valueKes: target.unitPrice,
          themeId,
        });
      }
      return prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0);
    });
  };

  const handleOpenBox = () => {
    setBoxOpen(true);
    void trackEvent({
      eventType: 'box_open',
      itemLabel: `Box (${bagCount} items)`,
      itemCategory: 'box',
      valueKes: bag.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
      themeId,
    });
  };

  const handleSocialClick = (channel: 'WhatsApp' | 'Instagram' | 'TikTok') => {
    void trackEvent({
      eventType: channel === 'WhatsApp' ? 'whatsapp_click' : 'social_click',
      itemLabel: channel,
      itemCategory: 'contact',
      valueKes: 0,
      themeId,
    });
  };

  const handleOpenLightbox = useCallback(
    (img: { src: string; title: string; caption: string }) => {
      setLightbox(img);
      void trackEvent({
        eventType: 'lightbox_open',
        itemLabel: img.title,
        itemCategory: 'gallery',
        valueKes: 0,
        themeId,
      });
    },
    [themeId],
  );

  const directWhatsAppUrl = `https://wa.me/${BUSINESS.whatsappDigits}?text=${encodeURIComponent(
    `Hello ${BUSINESS.name}, I would like to inquire about your ribbon flower bouquets and indoor decor packages.`,
  )}`;

  if (adminView) {
    return <AdminDashboard onClose={closeAdmin} />;
  }

  const useLightHeaderInk = !scrolledHeader && heroSlide.isLight;

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#140B10] text-[#FCF7F2]">
      {/* Scroll-choreographed 3D glossy balloons & petals descending from hero into #setup */}
      <BalloonFlightCanvas theme={activeTheme} />

      {/* Top Contact Strip + Main Single-Row Nav (zero backdrop-blur over WebGL) */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          scrolledHeader
            ? 'border-b border-[#FCF7F2]/12 bg-[#140B10]/96 text-[#FCF7F2]'
            : useLightHeaderInk
              ? 'bg-transparent text-[#231419]'
              : 'bg-transparent text-[#FAF5F1]'
        }`}
      >
        {/* Slim Aesthetic Contact Bar */}
        <div
          className={`border-b transition-colors duration-300 ${
            scrolledHeader
              ? 'border-[#FCF7F2]/10 bg-[#0E070B]/96 text-[#E8C99B]'
              : useLightHeaderInk
                ? 'border-[#231419]/12 text-[#231419]/85'
                : 'border-[#FAF5F1]/14 text-[#F0D4A8]'
          }`}
        >
          <div className="mx-auto flex h-8 max-w-[1440px] items-center justify-center gap-x-5 gap-y-1 px-4 text-[11px] font-semibold tracking-wide sm:justify-between sm:px-8 lg:px-12">
            <a
              href={directWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleSocialClick('WhatsApp')}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap transition-opacity hover:opacity-70"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              <span className="tabular-nums">{BUSINESS.whatsappDisplay}</span>
            </a>

            <div className="flex items-center gap-4">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleSocialClick('Instagram')}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap transition-opacity hover:opacity-70"
              >
                <InstagramIcon className="h-3.5 w-3.5" />
                <span>{BUSINESS.instagram}</span>
              </a>
              <span aria-hidden="true" className="opacity-30">
                ·
              </span>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleSocialClick('TikTok')}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap transition-opacity hover:opacity-70"
              >
                <TikTokIcon className="h-3.5 w-3.5" />
                <span>{BUSINESS.tiktok}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Main Navigation Row */}
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
          <a
            href="#top"
            className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight transition-opacity hover:opacity-75 sm:text-2xl"
          >
            {BUSINESS.shortName}
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-xs font-semibold tracking-[0.12em] uppercase opacity-85 md:flex"
          >
            <a href="#top" className="whitespace-nowrap transition-opacity hover:opacity-60">
              Bouquets
            </a>
            <a href="#setup" className="whitespace-nowrap transition-opacity hover:opacity-60">
              Room Decor
            </a>
            <a href="#packages" className="whitespace-nowrap transition-opacity hover:opacity-60">
              Packages
            </a>
            <a href="#gallery" className="whitespace-nowrap transition-opacity hover:opacity-60">
              Lookbook
            </a>
          </nav>

          <button
            type="button"
            onClick={handleOpenBox}
            className={`flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-3.5 pr-1.5 text-xs font-bold transition-colors ${
              useLightHeaderInk
                ? 'bg-[#231419] text-[#FCF7F2] hover:bg-[#85213C]'
                : 'bg-[#FCF7F2] text-[#221218] hover:bg-[#E8C99B]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Your Box</span>
            <span
              key={badgePopKey}
              className={`bag-pop flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                useLightHeaderInk
                  ? 'bg-[#E8C99B] text-[#231419]'
                  : 'bg-[#221218] text-[#FCF7F2]'
              }`}
            >
              {bagCount}
            </span>
          </button>
        </div>
      </header>

      <main id="top" className="relative z-20">
        {/* 1. FULL-BLEED COLOR-SHIFTING SATIN RIBBON BOUQUET HERO CAROUSEL */}
        <BouquetHeroCarousel
          onSlideChange={handleSlideChange}
          onAddSlideBouquet={handleAddSlideBouquet}
        />

        {/* 2. ROOM DECOR LOOKBOOK CAROUSEL — Color-shifting showcase matching the bouquet hero */}
        <RoomDecorCarousel
          themeId={themeId}
          onSelectTheme={handleSelectTheme}
          onBookPackage={(pkgId, roomTitle) => {
            const pkg = PACKAGES.find((p) => p.id === pkgId);
            if (!pkg) return;
            addToBag({
              id: `pkg_${pkg.id}_${themeId}`,
              kind: 'package',
              title: `${pkg.name} Package`,
              subtitle: `${roomTitle} look · ${pkg.balloonCount} balloons · ${activeTheme.name}`,
              unitPrice: pkg.price,
            });
          }}
          onOpenLightbox={handleOpenLightbox}
        />

        {/* 3. HIGH-PSYCHOLOGY, RICHLY COLORED INDOOR DECOR PACKAGES */}
        <section
          id="packages"
          className="relative overflow-hidden bg-[#1D0D15] px-5 py-20 text-[#FCF7F2] sm:px-8 sm:py-28 lg:px-12"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 72% 48% at 50% 0%, rgba(133, 33, 60, 0.42) 0%, rgba(29, 13, 21, 0) 70%), radial-gradient(ellipse 55% 40% at 88% 92%, rgba(232, 201, 155, 0.12) 0%, rgba(29, 13, 21, 0) 65%)',
          }}
        >
          <div className="relative mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-6 border-b border-[#FCF7F2]/14 pb-9 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#E8C99B] uppercase">
                  Transparent Pricing · Zero Hidden Fees
                </p>
                <h2
                  className="font-display mt-3 text-[clamp(2.4rem,4.6vw,4rem)] font-semibold leading-[1.0] text-[#FCF7F2]"
                  style={{ textWrap: 'balance' }}
                >
                  Choose the moment they will <span className="italic font-normal text-[#E8C99B]">never</span> forget.
                </h2>
              </div>
              <div className="max-w-xs text-sm leading-relaxed text-[#FCF7F2]/75">
                Active palette: <strong className="font-semibold text-[#E8C99B]">{activeTheme.name}</strong>.
                <br />
                Every tier is custom-matched to your room colours before arrival.
              </div>
            </div>

            {/* 3 Tier Cards — Cute & Cozy (KES 2,500) stands out as the luminous hero spotlight card */}
            <div className="mt-12 grid grid-cols-1 items-stretch gap-7 lg:grid-cols-3 lg:gap-8">
              {PACKAGES.map((pkg) => {
                const isFeatured = Boolean(pkg.highlight);
                const isLuxe = pkg.id === 'corporate_luxe';
                return (
                  <article
                    key={pkg.id}
                    className={`group flex flex-col overflow-hidden rounded-3xl transition-transform duration-300 hover:-translate-y-1 ${
                      isFeatured
                        ? 'relative z-10 bg-[#FCF6F0] text-[#231419] shadow-[0_38px_90px_-18px_rgba(232,201,155,0.32)] ring-2 ring-[#E8C99B] lg:-my-5'
                        : isLuxe
                          ? 'border border-[#E8C99B]/22 bg-[#130A0F] text-[#FCF7F2]'
                          : 'border border-[#FCF7F2]/14 bg-[#221119] text-[#FCF7F2]'
                    }`}
                  >
                    {/* Photoreal Setup Preview Header */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#140B10]">
                      <img
                        src={pkg.image}
                        alt={pkg.imageAlt}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
                        style={{
                          background: isFeatured
                            ? 'linear-gradient(to top, rgba(35,20,25,0.72), transparent)'
                            : 'linear-gradient(to top, rgba(19,10,15,0.78), transparent)',
                        }}
                      />
                      <div className="absolute inset-x-5 bottom-3.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#FCF7F2]">
                        <span className="tabular-nums">
                          {pkg.number} · {pkg.balloonCount} Balloons
                        </span>
                        <span className="tabular-nums text-[#E8C99B]">
                          {pkg.candleCount} LED Candles
                        </span>
                      </div>
                      {isFeatured && (
                        <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#85213C] px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-[#FCF7F2] shadow-lg">
                          <Sparkles className="h-3 w-3 text-[#E8C99B]" />
                          {pkg.highlight}
                        </div>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col p-7">
                      <p
                        className={`text-xs font-semibold ${
                          isFeatured ? 'text-[#85213C]' : 'text-[#E8C99B]'
                        }`}
                      >
                        {pkg.occasion}
                      </p>

                      <h3
                        className={`font-display mt-2 text-3xl font-semibold leading-tight ${
                          isFeatured ? 'text-[#231419]' : 'text-[#FCF7F2]'
                        }`}
                      >
                        {pkg.name}
                      </h3>

                      <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <p
                          className={`font-display text-[2.6rem] font-bold leading-none tabular-nums ${
                            isFeatured ? 'text-[#85213C]' : 'text-[#FCF7F2]'
                          }`}
                        >
                          {formatKes(pkg.price)}
                        </p>
                      </div>

                      <p
                        className={`mt-2.5 text-xs font-semibold tabular-nums ${
                          isFeatured ? 'text-[#5C454D]' : 'text-[#E8C99B]/90'
                        }`}
                      >
                        {pkg.perBalloonNote}
                      </p>

                      <p
                        className={`mt-3 text-sm leading-relaxed ${
                          isFeatured ? 'text-[#4D3840]' : 'text-[#FCF7F2]/75'
                        }`}
                      >
                        {pkg.summary}
                      </p>

                      <ul
                        className={`mt-6 flex-1 space-y-2.5 border-t pt-5 text-sm ${
                          isFeatured
                            ? 'border-[#231419]/12 text-[#231419]/90'
                            : 'border-[#FCF7F2]/12 text-[#FCF7F2]/88'
                        }`}
                      >
                        {pkg.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <Check
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                isFeatured ? 'text-[#85213C]' : 'text-[#E8C99B]'
                              }`}
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-7 flex flex-col gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleAddPackage(pkg.id)}
                          className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold tabular-nums transition-colors ${
                            isFeatured
                              ? 'bg-[#85213C] text-[#FCF7F2] shadow-lg hover:bg-[#6A182E]'
                              : isLuxe
                                ? 'bg-[#E8C99B] text-[#221218] hover:bg-[#F3DCB8]'
                                : 'bg-[#FCF7F2]/12 text-[#FCF7F2] ring-1 ring-[#FCF7F2]/25 hover:bg-[#FCF7F2] hover:text-[#221218]'
                          }`}
                        >
                          <Plus className="h-4 w-4" />
                          {isFeatured
                            ? `Book ${pkg.name} · ${formatKes(pkg.price)}`
                            : `Book ${pkg.name}`}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Clean Visual Scale Comparison Strip */}
            <div className="mt-12 grid grid-cols-2 divide-y divide-[#FCF7F2]/12 rounded-2xl border border-[#FCF7F2]/12 bg-[#140B10]/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E8C99B] uppercase">
                  Balloons
                </p>
                <p className="mt-1.5 text-sm font-semibold tabular-nums text-[#FCF7F2]">
                  <span className="text-[#E8C99B]">50</span> → 120 → 240
                </p>
                <p className="mt-0.5 text-xs text-[#FCF7F2]/55">Full ceiling reveal from KES 2,500</p>
              </div>
              <div className="p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E8C99B] uppercase">
                  LED Candles
                </p>
                <p className="mt-1.5 text-sm font-semibold tabular-nums text-[#FCF7F2]">
                  <span className="text-[#E8C99B]">12</span> → 24 → 48
                </p>
                <p className="mt-0.5 text-xs text-[#FCF7F2]/55">Warm ambient glow included</p>
              </div>
              <div className="p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E8C99B] uppercase">
                  Balloon Stands
                </p>
                <p className="mt-1.5 text-sm font-semibold tabular-nums text-[#FCF7F2]">
                  <span className="text-[#E8C99B]">Optional</span> · 2 · 4
                </p>
                <p className="mt-0.5 text-xs text-[#FCF7F2]/55">Framed symmetrical height</p>
              </div>
              <div className="p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E8C99B] uppercase">
                  Styling Team
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#FCF7F2]">
                  <span className="text-[#E8C99B]">Set Up</span> → Name Foil → 2-Person
                </p>
                <p className="mt-0.5 text-xs text-[#FCF7F2]/55">Stress-free installation</p>
              </div>
            </div>

            {/* Complete Surprise Bundle Banner */}
            <div className="mt-10 overflow-hidden rounded-3xl border border-[#E8C99B]/35 bg-[#85213C] p-6 sm:p-9">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-xl">
                  <p className="text-xs font-semibold tracking-[0.18em] text-[#F0D4A8] uppercase">
                    Pair Room + Bouquet In One Booking
                  </p>
                  <h3 className="font-display mt-2 text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight text-[#FCF7F2]">
                    Complete Surprise Bundle
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#FCF7F2]/85">
                    Start with our signature <strong className="text-[#FCF7F2]">Cute &amp; Cozy Setup (KES 2,500)</strong> and pair it with a <strong className="text-[#FCF7F2]">5-Flower Satin Bouquet (KES 550)</strong> for a full surprise at <strong className="text-[#F0D4A8] tabular-nums">KES 3,050</strong> — or upgrade to Classic + 10 Roses.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleAddBundle('cute_cozy', 5)}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-[#FCF7F2] px-6 text-sm font-bold tabular-nums text-[#231419] transition-colors hover:bg-[#F0D4A8]"
                  >
                    <Plus className="h-4 w-4" />
                    Cozy + 5 Roses · KES 3,050
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBundle('classic', 10)}
                    className="inline-flex h-12 items-center gap-2 rounded-full border border-[#FCF7F2]/35 px-5 text-xs font-bold tabular-nums text-[#FCF7F2] transition-colors hover:border-[#F0D4A8] hover:text-[#F0D4A8]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Classic + 10 Roses · KES 5,800
                  </button>
                </div>
              </div>
            </div>

            {/* Quiet Real-Fact Booking Reassurance */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-[#FCF7F2]/70">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#E8C99B]" />
                Direct WhatsApp pricing — no hidden extras
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-[#E8C99B]" />
                Custom colours confirmed before setup
              </span>
              <a
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleSocialClick('WhatsApp')}
                className="inline-flex items-center gap-2 text-[#E8C99B] hover:underline"
              >
                <WhatsAppIcon className="h-4 w-4" />
                Book directly on {BUSINESS.whatsappDisplay}
              </a>
            </div>
          </div>
        </section>

        {/* 4. INTERACTIVE SATIN RIBBON BOUQUET STUDIO — Warm Champagne-Cream Contrast Band */}
        <section
          id="bouquets"
          className="relative bg-[#F4EAE0] px-5 py-20 text-[#231419] sm:px-8 sm:py-28 lg:px-12"
        >
          <div className="mx-auto max-w-7xl">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
              {/* Left: Live-Switching Studio Bouquet Photography */}
              <div className="lg:col-span-6">
                <div className="relative overflow-hidden rounded-3xl bg-[#E7DACB] shadow-xl">
                  <div className="relative aspect-[3/4] w-full max-h-[620px]">
                    {BOUQUET_COLORS.map((c) => (
                      <img
                        key={`${c.id}_multi`}
                        src={c.imageBySize[10]}
                        alt={`${c.name} handmade satin ribbon rose bouquet`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                          activeBouquetImage === c.imageBySize[10] &&
                          !(bouquetSize === 1 && c.id === 'crimson_velvet')
                            ? 'opacity-100'
                            : 'pointer-events-none opacity-0'
                        }`}
                      />
                    ))}
                    <img
                      src={PHOTOS.bouquetSingle}
                      alt="Single handmade deep crimson satin ribbon rose in matte black and rose-gold wrap"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                        bouquetColor === 'crimson_velvet' && bouquetSize === 1
                          ? 'opacity-100'
                          : 'pointer-events-none opacity-0'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenLightbox({
                        src: activeBouquetImage,
                        title: `${bouquetSize}-Flower ${activeBouquetColor.name} Bouquet`,
                        caption: 'Hand-folded satin ribbon roses with optional glitter, butterflies, note ribbon, or keepsake card.',
                      })
                    }
                    className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-[#231419]/88 px-4 py-2 text-xs font-semibold text-[#FCF7F2] transition-colors hover:bg-[#85213C]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Zoom bouquet
                  </button>
                </div>
              </div>

              {/* Right: Live Satin Bouquet Price Configurator */}
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#85213C] uppercase">
                  Build Your Keepsake
                </p>
                <h2
                  className="font-display mt-2 text-[clamp(2.2rem,3.9vw,3.5rem)] font-semibold leading-[1.03] text-[#231419]"
                  style={{ textWrap: 'balance' }}
                >
                  Flower Ribbon Bouquet Studio
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#5C454D]">
                  Roses that stay as crisp as the night they arrived. Pick your colour wrap, stem count, and finishing touches below.
                </p>

                {/* Colour Wrap Selector */}
                <div className="mt-6">
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#5C454D] uppercase">
                    Ribbon Palette
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {BOUQUET_COLORS.map((c) => {
                      const active = c.id === bouquetColor;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setBouquetColor(c.id)}
                          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#231419] bg-[#231419] text-[#FCF7F2]'
                              : 'border-[#231419]/20 bg-white/60 text-[#231419] hover:border-[#85213C]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{
                              background: `linear-gradient(135deg, ${c.swatchA} 48%, ${c.swatchB} 52%)`,
                            }}
                          />
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stem Count Table with transparent per-stem value */}
                <div className="mt-6 divide-y divide-[#231419]/12 border-y border-[#231419]/14">
                  {BOUQUET_SIZES.map((row) => {
                    const selected = row.size === bouquetSize;
                    return (
                      <button
                        key={row.size}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setBouquetSize(row.size)}
                        className={`flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors ${
                          selected
                            ? 'bg-[#85213C] text-[#FCF7F2]'
                            : 'text-[#231419] hover:bg-[#231419]/6'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-[#E8C99B] bg-[#E8C99B]'
                                : 'border-[#231419]/35'
                            }`}
                          >
                            {selected && <span className="h-2 w-2 rounded-full bg-[#85213C]" />}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold">
                                {row.size} {row.size === 1 ? 'Flower' : 'Flowers'}
                              </p>
                              {row.tag && (
                                <span
                                  className={`text-[11px] font-semibold ${
                                    selected ? 'text-[#E8C99B]' : 'text-[#85213C]'
                                  }`}
                                >
                                  · {row.tag}
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-xs tabular-nums ${
                                selected ? 'text-[#FCF7F2]/80' : 'text-[#5C454D]'
                              }`}
                            >
                              {row.note} · KES {row.perStem}/rose
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-display text-2xl font-bold tabular-nums ${
                            selected ? 'text-[#F0D4A8]' : 'text-[#231419]'
                          }`}
                        >
                          {formatKes(row.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Optional Extras */}
                <div className="mt-6">
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#5C454D] uppercase">
                    Optional Finishing Touches
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {BOUQUET_EXTRAS.map((extra) => {
                      const active = bouquetExtras.includes(extra.id);
                      return (
                        <button
                          key={extra.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleToggleExtra(extra.id)}
                          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                            active
                              ? 'border-[#85213C] bg-[#85213C]/10 text-[#231419]'
                              : 'border-[#231419]/14 bg-white/70 text-[#231419] hover:border-[#85213C]/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold">{extra.name}</p>
                            <p className="truncate text-[11px] text-[#5C454D]">{extra.detail}</p>
                          </div>
                          <span className="shrink-0 text-xs font-bold tabular-nums text-[#85213C]">
                            +{formatKes(extra.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Total & Add CTA */}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#231419]/14 pt-6">
                  <div>
                    <p className="text-xs font-medium text-[#5C454D]">Your bouquet total</p>
                    <p className="font-display text-4xl font-bold tabular-nums text-[#231419]">
                      {formatKes(bouquetTotal)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddBouquet}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#231419] px-7 text-sm font-bold text-[#FCF7F2] transition-colors hover:bg-[#85213C]"
                  >
                    <Plus className="h-4 w-4" />
                    Add Bouquet to Box
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. EDITORIAL LOOKBOOK GALLERY — Original Studio & Suite Photography */}
        <section
          id="gallery"
          className="relative bg-[#140B10] px-5 py-20 text-[#FCF7F2] sm:px-8 sm:py-28 lg:px-12"
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#E8C99B] uppercase">
                  Curated Lookbook
                </p>
                <h2 className="font-display mt-2 text-[clamp(2.2rem,3.8vw,3.3rem)] font-semibold leading-tight text-[#FCF7F2]">
                  Bouquets &amp; Signature Room Setups
                </h2>
              </div>
              <p className="max-w-xs text-sm text-[#FCF7F2]/68">
                Tap any photograph to inspect details full-screen. Custom colour pairings welcome.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {GALLERY_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    handleOpenLightbox({
                      src: item.src,
                      title: item.title,
                      caption: item.caption,
                    })
                  }
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#FCF7F2]/12 bg-[#1D1017] text-left transition-transform duration-300 hover:-translate-y-1 hover:border-[#E8C99B]/45"
                >
                  <div className="aspect-[4/4.3] w-full overflow-hidden bg-[#120A0E]">
                    <img
                      src={item.src}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E8C99B] uppercase">
                      {item.category}
                    </p>
                    <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#FCF7F2]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#FCF7F2]/70">
                      {item.caption}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Aesthetic Reach-Out Icons & Admin Dashboard Entry */}
      <footer className="relative z-20 bg-[#0E070B] px-5 py-14 text-[#FCF7F2] sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl border-t border-[#FCF7F2]/12 pt-10">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="font-display text-3xl font-semibold text-[#FCF7F2]">
                {BUSINESS.name}
              </p>
              <p className="mt-2 text-sm text-[#FCF7F2]/70">
                {BUSINESS.tagline}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleSocialClick('WhatsApp')}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E8C99B]/30 bg-[#1A0E14] px-4 text-xs font-semibold text-[#E8C99B] transition-colors hover:border-[#E8C99B] hover:bg-[#E8C99B] hover:text-[#221218]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span className="tabular-nums">{BUSINESS.whatsappDisplay}</span>
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleSocialClick('Instagram')}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#FCF7F2]/18 bg-[#1A0E14] px-4 text-xs font-semibold text-[#FCF7F2]/90 transition-colors hover:border-[#E8C99B] hover:text-[#E8C99B]"
                >
                  <InstagramIcon className="h-4 w-4" />
                  <span>{BUSINESS.instagram}</span>
                </a>
                <a
                  href={TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleSocialClick('TikTok')}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#FCF7F2]/18 bg-[#1A0E14] px-4 text-xs font-semibold text-[#FCF7F2]/90 transition-colors hover:border-[#E8C99B] hover:text-[#E8C99B]"
                >
                  <TikTokIcon className="h-4 w-4" />
                  <span>{BUSINESS.tiktok}</span>
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleOpenBox}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#FCF7F2]/24 px-5 text-sm font-medium text-[#FCF7F2] transition-colors hover:border-[#E8C99B] hover:text-[#E8C99B]"
              >
                <ShoppingBag className="h-4 w-4" />
                Open Box ({bagCount})
              </button>
              <a
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleSocialClick('WhatsApp')}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1C7448] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#155C39]"
              >
                <WhatsAppIcon className="h-4 w-4" />
                Book on WhatsApp
              </a>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#FCF7F2]/8 pt-6 text-[11px] text-[#FCF7F2]/45">
            <span>© {new Date().getFullYear()} {BUSINESS.name}</span>
            <button
              type="button"
              onClick={openAdmin}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#FCF7F2]/14 px-3.5 py-1.5 text-[11px] font-semibold text-[#FCF7F2]/65 transition-colors hover:border-[#E8C99B]/55 hover:text-[#E8C99B]"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Admin Dashboard
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Confirmation */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[#FCF7F2] px-5 py-2.5 text-xs font-bold text-[#221218] shadow-2xl"
        >
          <Check className="h-4 w-4 text-[#1C7448]" />
          {toast}
        </div>
      )}

      {/* Slide-Over WhatsApp Box Drawer */}
      <BoxDrawer
        open={boxOpen}
        items={bag}
        theme={activeTheme}
        onClose={() => setBoxOpen(false)}
        onUpdateQty={handleUpdateQty}
        onClear={() => setBag([])}
        onWhatsAppClick={(totalKes, summary) => {
          void trackEvent({
            eventType: 'whatsapp_click',
            itemLabel: summary.slice(0, 120),
            itemCategory: 'box',
            valueKes: totalKes,
            themeId,
          });
        }}
      />

      {/* Full-Resolution Photo Lightbox */}
      <LightboxModal image={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}
