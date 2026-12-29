export type PackageId = 'cute_cozy' | 'classic' | 'corporate_luxe';

export type ThemeId = 'black_pink' | 'crimson_noir' | 'champagne_ivory' | 'royal_navy';

export type BouquetSize = 1 | 5 | 7 | 10;

export type BouquetExtraId = 'glitters' | 'butterflies' | 'note_ribbon' | 'card_letter';

export type BouquetColorId = 'crimson_velvet' | 'gold_champagne' | 'blush_ivory' | 'royal_navy';

export interface DecorPackage {
  id: PackageId;
  number: string;
  name: string;
  occasion: string;
  price: number;
  balloonCount: number;
  candleCount: number;
  standCount: number;
  setupLabel: string;
  image: string;
  imageAlt: string;
  highlight?: string;
  summary: string;
  perBalloonNote: string;
  features: string[];
  recommendedBouquetSize: BouquetSize;
}

export interface ThemePalette {
  id: ThemeId;
  name: string;
  primarySwatch: string;
  secondarySwatch: string;
  balloonDarkHex: number;
  balloonAccentHex: number;
  foilHex: number;
  petalHex: number;
}

export interface BouquetExtra {
  id: BouquetExtraId;
  name: string;
  price: number;
  detail: string;
}

export interface BouquetSlide {
  id: string;
  indexLabel: string;
  colorId: BouquetColorId;
  size: BouquetSize;
  price: number;
  headlineTop: string;
  headlineItalic: string;
  kicker: string;
  description: string;
  specLabel: string;
  specValue: string;
  image: string;
  imageAlt: string;
  bgHex: string;
  bgEdgeHex: string;
  isLight: boolean;
  accentHex: string;
  petalColor: string;
  buttonBg: string;
  buttonText: string;
}

export interface RoomDecorSlide {
  id: string;
  indexLabel: string;
  shortLabel: string;
  packageId: PackageId;
  themeId: ThemeId;
  kicker: string;
  headlineTop: string;
  headlineItalic: string;
  description: string;
  price: number;
  highlights: [string, string, string];
  image: string;
  imageAlt: string;
  bgHex: string;
  bgEdgeHex: string;
  accentHex: string;
  glowRgba: string;
}

export interface BagItem {
  id: string;
  kind: 'package' | 'bouquet' | 'custom_setup' | 'bundle';
  title: string;
  subtitle: string;
  unitPrice: number;
  quantity: number;
}

export const BUSINESS = {
  name: 'Luxury Gifting and Deco',
  shortName: 'Luxury Gifting',
  tagline: 'Turning your moments into unforgettable memories.',
  pillars: ['Affordable Luxury', 'Professional Setup', 'Elegant Touch', 'Make Every Moment Special'],
  whatsappDisplay: '0113 669 558',
  whatsappDigits: '254113669558',
  instagram: '@pribouquets',
  tiktok: '@kayhilda',
} as const;

export const PHOTOS = {
  bedroomSetup: '/assets/aistudio/1000952866_d0dfd3d5.jpg',
  setupClassicArch: '/src/assets/images/setup_classic_arch_1798553173506.jpg',
  setupCorporateLuxe: '/src/assets/images/setup_corporate_luxe_1798553173400.jpg',
  roomFairyChampagne: '/src/assets/images/room_fairy_champagne_1798554133224.jpg',
  roomNoirSilver: '/src/assets/images/room_noir_silver_1798554134794.jpg',
  roomMilestoneBlack: '/src/assets/images/room_milestone_black_1798554135093.jpg',
  bouquetCrimson: '/src/assets/images/bouquet_crimson_hero_1798553171658.jpg',
  bouquetGoldChampagne: '/src/assets/images/bouquet_gold_champagne_1798554134963.jpg',
  bouquetBlush: '/src/assets/images/bouquet_blush_ivory_1798553171779.jpg',
  bouquetNavy: '/src/assets/images/bouquet_royal_navy_1798553172920.jpg',
  bouquetSingle: '/src/assets/images/bouquet_single_red_1798553172964.jpg',
} as const;

export const BOUQUET_SLIDES: BouquetSlide[] = [
  {
    id: 'crimson_ten',
    indexLabel: '01',
    colorId: 'crimson_velvet',
    size: 10,
    price: 1000,
    headlineTop: 'WRAPPED TO BE',
    headlineItalic: 'kept.',
    kicker: '10-Flower Satin Rose Bouquet',
    description:
      'Hand-folded deep crimson satin roses dressed in matte obsidian & rose-gold couture wrap with a pearl brooch bow.',
    specLabel: 'Signature Wrap',
    specValue: '10 stems · Never wilts · KES 100 / rose',
    image: PHOTOS.bouquetCrimson,
    imageAlt:
      'Ten-stem deep crimson handmade satin ribbon rose bouquet in matte black and rose-gold pleated paper with a crystal pearl brooch bow',
    bgHex: '#85213C',
    bgEdgeHex: '#5B1328',
    isLight: false,
    accentHex: '#F0D4A8',
    petalColor: '#D6456A',
    buttonBg: '#FAF4EF',
    buttonText: '#231018',
  },
  {
    id: 'gold_champagne_ten',
    indexLabel: '02',
    colorId: 'gold_champagne',
    size: 10,
    price: 1000,
    headlineTop: 'SPUN IN',
    headlineItalic: 'gold.',
    kicker: '10-Flower Gold & Champagne Bouquet',
    description:
      'Shimmer-dusted champagne-gold and warm ivory ribbon roses wrapped in pleated ivory couture paper with a pearl-pinned gold bow.',
    specLabel: 'Warm Luxe',
    specValue: '10 stems · Gold shimmer finish',
    image: PHOTOS.bouquetGoldChampagne,
    imageAlt:
      'Ten-stem champagne-gold and warm ivory handmade satin ribbon rose bouquet dusted with fine shimmer in brushed-gold-trimmed ivory wrap',
    bgHex: '#332215',
    bgEdgeHex: '#1E130B',
    isLight: false,
    accentHex: '#F0D4A8',
    petalColor: '#DFB97C',
    buttonBg: '#F4E6CE',
    buttonText: '#23150B',
  },
  {
    id: 'blush_seven',
    indexLabel: '03',
    colorId: 'blush_ivory',
    size: 7,
    price: 700,
    headlineTop: 'CRAFTED IN',
    headlineItalic: 'satin.',
    kicker: '7-Flower Butterfly Bouquet',
    description:
      'Dusty rose-pink and champagne-ivory ribbon roses tucked with translucent white organza butterflies in soft pleated silk paper.',
    specLabel: 'Soft Romantic',
    specValue: '7 stems · Butterfly option +KES 50',
    image: PHOTOS.bouquetBlush,
    imageAlt:
      'Seven-stem dusty rose-pink and champagne-ivory handmade satin ribbon rose bouquet with sheer white butterflies in pleated blush silk paper',
    bgHex: '#E6B8B6',
    bgEdgeHex: '#CFA0A0',
    isLight: true,
    accentHex: '#6E1832',
    petalColor: '#FCE8EA',
    buttonBg: '#2B141D',
    buttonText: '#FAF5F3',
  },
  {
    id: 'navy_ten',
    indexLabel: '04',
    colorId: 'royal_navy',
    size: 10,
    price: 1000,
    headlineTop: 'BLUE FOR',
    headlineItalic: 'forever.',
    kicker: '10-Flower Royal Navy Bouquet',
    description:
      'Midnight navy and powder-blue satin blooms finished with pearl & gold filler sprigs and a silver-edged double satin bow.',
    specLabel: 'Statement Piece',
    specValue: '10 stems · Pearl & gold trim',
    image: PHOTOS.bouquetNavy,
    imageAlt:
      'Ten-stem royal navy and powder-blue handmade satin ribbon rose bouquet with pearl baby breath sprigs in silver-edged midnight wrap',
    bgHex: '#14263C',
    bgEdgeHex: '#0B1726',
    isLight: false,
    accentHex: '#E5CA99',
    petalColor: '#6EA1D6',
    buttonBg: '#F6F2EC',
    buttonText: '#14263C',
  },
  {
    id: 'single_crimson',
    indexLabel: '05',
    colorId: 'crimson_velvet',
    size: 1,
    price: 150,
    headlineTop: 'ONE PERFECT',
    headlineItalic: 'stem.',
    kicker: 'Single Satin Rose',
    description:
      'An unforgettable single handmade ribbon rose folded in crisp origami-pleated black paper with rose-gold edging.',
    specLabel: 'Sweet Gesture',
    specValue: '1 stem · Starts at KES 150',
    image: PHOTOS.bouquetSingle,
    imageAlt:
      'Single deep crimson handmade satin ribbon rose in origami-pleated matte black and rose-gold wrap on warm cream backdrop',
    bgHex: '#ECE0CD',
    bgEdgeHex: '#D8C8B2',
    isLight: true,
    accentHex: '#8C1D3A',
    petalColor: '#B52B4D',
    buttonBg: '#231419',
    buttonText: '#FAF5F3',
  },
];

export const ROOM_SLIDES: RoomDecorSlide[] = [
  {
    id: 'fairy_champagne',
    indexLabel: '01',
    shortLabel: 'Fairy & Gold',
    packageId: 'cute_cozy',
    themeId: 'champagne_ivory',
    kicker: 'Cute & Cozy · Fan Favorite',
    headlineTop: 'GLOW LIKE',
    headlineItalic: 'candlelight.',
    description:
      'Clear and pearl-champagne ceiling balloons framed with warm cascading fairy lights, scattered petals, and 12 glowing LED candles ready behind the door.',
    price: 2500,
    highlights: ['50 Balloons + Curtain Lights', 'Happy Birthday Banner Foil', '12 LED Candles & Petals'],
    image: PHOTOS.roomFairyChampagne,
    imageAlt:
      'Warm fairy-light bedroom birthday setup with clear and champagne balloons on the ceiling, glowing Happy Birthday sign, blush roses, candlelit cake, and glass LED candles',
    bgHex: '#312014',
    bgEdgeHex: '#191009',
    accentHex: '#F0D4A8',
    glowRgba: 'rgba(232, 190, 128, 0.24)',
  },
  {
    id: 'noir_silver',
    indexLabel: '02',
    shortLabel: 'Noir & Silver',
    packageId: 'classic',
    themeId: 'crimson_noir',
    kicker: 'Classic Celebration · Modern',
    headlineTop: 'SLEEK IN',
    headlineItalic: 'silver.',
    description:
      'Glossy obsidian-black and mirror-chrome silver balloons framing a warm wood suite, accented by a metallic crimson heart foil and matching red satin bouquet.',
    price: 4800,
    highlights: ['120 Black & Chrome Balloons', '2 Big Hearts & Name Foil', '24 LED Candles & 2 Stands'],
    image: PHOTOS.roomNoirSilver,
    imageAlt:
      'Modern fluted walnut bedroom surprise featuring black and metallic chrome silver balloons, crimson foil heart, silver Happy Birthday letters on the bed, and wrapped red rose bouquet',
    bgHex: '#1A1C22',
    bgEdgeHex: '#0E0F13',
    accentHex: '#E5E8EE',
    glowRgba: 'rgba(190, 200, 218, 0.16)',
  },
  {
    id: 'milestone_black',
    indexLabel: '03',
    shortLabel: 'Black & Ribbons',
    packageId: 'classic',
    themeId: 'champagne_ivory',
    kicker: 'Classic Celebration · Suite',
    headlineTop: 'DRESSED IN',
    headlineItalic: 'ribbons.',
    description:
      'Full obsidian and brushed-champagne ceiling cloud with long curling ribbons trailing down to satin-bow pillows and a sculpted petal heart centerpiece.',
    price: 4800,
    highlights: ['120 Balloons + Trailing Ribbons', 'Custom Age / Name Foil', 'Satin Pillow & Petal Styling'],
    image: PHOTOS.roomMilestoneBlack,
    imageAlt:
      'Hotel suite milestone birthday setup with black and champagne ceiling balloon cloud, curling ribbons, black satin bows on white pillows, and black-and-gold petal heart',
    bgHex: '#251E18',
    bgEdgeHex: '#130F0C',
    accentHex: '#EAD0A6',
    glowRgba: 'rgba(224, 195, 145, 0.2)',
  },
  {
    id: 'black_pink_real',
    indexLabel: '04',
    shortLabel: 'Black & Pink',
    packageId: 'cute_cozy',
    themeId: 'black_pink',
    kicker: 'Cute & Cozy · Signature Real Photo',
    headlineTop: 'THE ICONIC',
    headlineItalic: 'reveal.',
    description:
      'Our classic black and blush-pink ceiling balloon cloud composed straight-on above the headboard with Happy Birthday foils, heart balloons, and floor clusters.',
    price: 2500,
    highlights: ['50 Black & Pink Balloons', '2 Heart Foils & Banner', 'Petals & Curly Ribbons'],
    image: PHOTOS.bedroomSetup,
    imageAlt:
      'Frontal real bedroom photo with Black and Pink ceiling balloon cloud, Happy Birthday foil banner, heart foils, rose-petal border, plush teddy, money bouquet, and cake box',
    bgHex: '#2C1322',
    bgEdgeHex: '#140910',
    accentHex: '#F3B4D2',
    glowRgba: 'rgba(224, 102, 160, 0.22)',
  },
  {
    id: 'royal_candlelit',
    indexLabel: '05',
    shortLabel: 'Candlelit Luxe',
    packageId: 'corporate_luxe',
    themeId: 'crimson_noir',
    kicker: 'Corporate / Luxe · Full Suite',
    headlineTop: 'GRAND BY',
    headlineItalic: 'candlelight.',
    description:
      'A dense 240-balloon ceiling canopy with four sculptural column stands, glowing candlelit aisle runner, and crimson rose-petal heart styled by a two-person team.',
    price: 9500,
    highlights: ['240 Balloons & 4 Stands', '48 Glowing LED Candles', '2-Person Full Installation'],
    image: PHOTOS.setupCorporateLuxe,
    imageAlt:
      'Opulent candlelit luxury hotel suite setup with black, rose-gold, and crimson ceiling balloons, velvet aisle runner lined with LED candles, four stands, and crimson petal heart',
    bgHex: '#260E16',
    bgEdgeHex: '#12060B',
    accentHex: '#EFC9A2',
    glowRgba: 'rgba(176, 46, 78, 0.26)',
  },
];

export const BOUQUET_COLORS: Array<{
  id: BouquetColorId;
  name: string;
  swatchA: string;
  swatchB: string;
  imageBySize: Record<BouquetSize, string>;
}> = [
  {
    id: 'crimson_velvet',
    name: 'Crimson Velvet',
    swatchA: '#85213C',
    swatchB: '#1A1315',
    imageBySize: {
      1: PHOTOS.bouquetSingle,
      5: PHOTOS.bouquetCrimson,
      7: PHOTOS.bouquetCrimson,
      10: PHOTOS.bouquetCrimson,
    },
  },
  {
    id: 'gold_champagne',
    name: 'Gold & Champagne',
    swatchA: '#D5B076',
    swatchB: '#F2E7D3',
    imageBySize: {
      1: PHOTOS.bouquetGoldChampagne,
      5: PHOTOS.bouquetGoldChampagne,
      7: PHOTOS.bouquetGoldChampagne,
      10: PHOTOS.bouquetGoldChampagne,
    },
  },
  {
    id: 'blush_ivory',
    name: 'Blush & Ivory',
    swatchA: '#D38B97',
    swatchB: '#EDE0CF',
    imageBySize: {
      1: PHOTOS.bouquetBlush,
      5: PHOTOS.bouquetBlush,
      7: PHOTOS.bouquetBlush,
      10: PHOTOS.bouquetBlush,
    },
  },
  {
    id: 'royal_navy',
    name: 'Royal Navy',
    swatchA: '#1A3458',
    swatchB: '#89B4DC',
    imageBySize: {
      1: PHOTOS.bouquetNavy,
      5: PHOTOS.bouquetNavy,
      7: PHOTOS.bouquetNavy,
      10: PHOTOS.bouquetNavy,
    },
  },
];

export const GALLERY_ITEMS = [
  {
    id: 'fairy_champagne_shot',
    src: PHOTOS.roomFairyChampagne,
    title: 'Fairy-Light & Champagne Reveal',
    category: 'Cute & Cozy · KES 2,500',
    caption: 'Clear and pearl-champagne ceiling balloons with cascading fairy lights, warm glowing script banner, blush roses, and LED candles.',
  },
  {
    id: 'gold_bouquet_shot',
    src: PHOTOS.bouquetGoldChampagne,
    title: 'Gold & Champagne Satin Bouquet',
    category: 'Ribbon Bouquet · 10 Stems',
    caption: 'Warm champagne-gold and ivory hand-folded satin ribbon roses with delicate shimmer dusting in pleated ivory-and-gold wrap.',
  },
  {
    id: 'noir_silver_shot',
    src: PHOTOS.roomNoirSilver,
    title: 'Obsidian & Chrome Silver Suite',
    category: 'Room Styling · Noir Theme',
    caption: 'Glossy black and mirror-silver balloons with a metallic crimson foil heart, bed foil letters, and black-wrapped red satin roses.',
  },
  {
    id: 'crimson_bouquet',
    src: PHOTOS.bouquetCrimson,
    title: 'Crimson Velvet Satin Bouquet',
    category: 'Ribbon Bouquet · 10 Stems',
    caption: 'Hand-folded crimson satin roses wrapped in matte black and rose-gold pleated paper with a crystal pearl brooch bow.',
  },
  {
    id: 'milestone_black_shot',
    src: PHOTOS.roomMilestoneBlack,
    title: 'Black & Champagne Ribbon Suite',
    category: 'Classic Celebration · KES 4,800',
    caption: 'Ceiling balloon cloud with trailing ribbons, satin-bow pillows, silver Happy Birthday banner, and sculpted black-and-gold petal heart.',
  },
  {
    id: 'navy_bouquet',
    src: PHOTOS.bouquetNavy,
    title: 'Royal Navy & Gold Pearl Bouquet',
    category: 'Ribbon Bouquet · 10 Stems',
    caption: 'Midnight navy and powder-blue handmade satin roses accented with pearl & gold sprigs in silver-trimmed wrap.',
  },
  {
    id: 'classic_arch_setup',
    src: PHOTOS.setupClassicArch,
    title: 'Classic Arch Birthday Suite',
    category: 'Classic Celebration · KES 4,800',
    caption: 'Black, blush-pink & champagne-gold balloon arch, fairy-light curtain backdrop, dual balloon stands, rose petals & 24 LED candles.',
  },
  {
    id: 'blush_bouquet',
    src: PHOTOS.bouquetBlush,
    title: 'Blush & Ivory Butterfly Wrap',
    category: 'Ribbon Bouquet · 7 Stems',
    caption: 'Dusty rose and champagne-ivory ribbon blooms paired with sheer organza butterflies and pleated cream silk paper.',
  },
  {
    id: 'luxe_suite_setup',
    src: PHOTOS.setupCorporateLuxe,
    title: 'Grand Candlelit Luxe Suite',
    category: 'Corporate / Luxe · KES 9,500',
    caption: 'Full 240-balloon ceiling cloud with trailing ribbons, velvet runner lined with 48 glowing glass LED candles, 4 stands & petal heart bed styling.',
  },
] as const;

export const PACKAGES: DecorPackage[] = [
  {
    id: 'cute_cozy',
    number: '01',
    name: 'Cute & Cozy',
    occasion: 'For warm, intimate surprises that feel effortlessly luxe',
    price: 2500,
    balloonCount: 50,
    candleCount: 12,
    standCount: 0,
    setupLabel: 'Full Setup Included',
    image: PHOTOS.roomFairyChampagne,
    imageAlt: 'Cute and Cozy warm fairy-light and champagne birthday bedroom reveal with clear ceiling balloons, glowing Happy Birthday light, petals, and LED candles',
    highlight: 'Most Popular · Start Here',
    summary: 'Everything you need for an unforgettable bedroom reveal — fairy-lit warmth, ceiling balloons, foils, petals, and LED candles fully styled for you.',
    perBalloonNote: 'KES 50 / balloon · best budget-to-wow ratio',
    features: [
      '50 Balloons styled cleanly',
      'Curtain Foil & Banner Foil',
      '2 Small Heart Foils',
      'Petals, Glue & Curly Ribbons',
      '12 LED Candles (set up for you)',
    ],
    recommendedBouquetSize: 5,
  },
  {
    id: 'classic',
    number: '02',
    name: 'Classic Celebration',
    occasion: 'For birthdays, proposals & unforgettable anniversaries',
    price: 4800,
    balloonCount: 120,
    candleCount: 24,
    standCount: 2,
    setupLabel: 'Custom Name Foil',
    image: PHOTOS.roomNoirSilver,
    imageAlt: 'Classic Celebration black and metallic chrome silver bedroom setup with crimson heart foil and wrapped rose bouquet',
    summary: 'More than double the balloons and candles of Cute & Cozy, plus custom name or age foils and dual balloon stands.',
    perBalloonNote: 'KES 40 / balloon · 20% lower cost per balloon',
    features: [
      '120 Balloons (100 Main + 20 Accent)',
      '2 Curtain Foils & Main Banner Foil',
      'Custom Name or Number Foil',
      '2 Big Hearts, 2 Small Hearts',
      'Petals, Glue & Ribbons',
      '24 LED Candles & 2 Balloon Stands',
    ],
    recommendedBouquetSize: 10,
  },
  {
    id: 'corporate_luxe',
    number: '03',
    name: 'Corporate / Luxe',
    occasion: 'For milestone nights, luxury hotels & grand events',
    price: 9500,
    balloonCount: 240,
    candleCount: 48,
    standCount: 4,
    setupLabel: '2-Person Full Team',
    image: PHOTOS.setupCorporateLuxe,
    imageAlt: 'Opulent Corporate and Luxe celebration suite with ceiling balloon canopy, candlelit aisle runner, four balloon column stands, and rose petal heart',
    summary: 'Show-stopping full-room coverage installed by our two-person team so every corner looks effortless.',
    perBalloonNote: 'KES 39 / balloon · our lowest rate per balloon',
    features: [
      '240 Balloons (200 Base + 40 Accent)',
      '3 Curtain Foils & 2 Banners / Numbers',
      '4 Big Hearts, 4 Small Hearts & Petals',
      'Glue, Ribbons, 48 LED Candles',
      '4 Balloon Stands & 2-Person Setup',
    ],
    recommendedBouquetSize: 10,
  },
];

export const THEMES: ThemePalette[] = [
  {
    id: 'champagne_ivory',
    name: 'Gold & Champagne',
    primarySwatch: '#2D2016',
    secondarySwatch: '#DFBC82',
    balloonDarkHex: 0x261b12,
    balloonAccentHex: 0xd9b67e,
    foilHex: 0xf0d4a2,
    petalHex: 0xe6caa0,
  },
  {
    id: 'black_pink',
    name: 'Black & Pink',
    primarySwatch: '#181416',
    secondarySwatch: '#EB74B0',
    balloonDarkHex: 0x171416,
    balloonAccentHex: 0xec6eb0,
    foilHex: 0xdd4293,
    petalHex: 0xe66aa8,
  },
  {
    id: 'crimson_noir',
    name: 'Crimson & Noir',
    primarySwatch: '#171314',
    secondarySwatch: '#9E1F3A',
    balloonDarkHex: 0x151213,
    balloonAccentHex: 0x9e1f3a,
    foilHex: 0xd4a15e,
    petalHex: 0xb1223a,
  },
  {
    id: 'royal_navy',
    name: 'Royal Navy & Silver',
    primarySwatch: '#14263C',
    secondarySwatch: '#89B4DC',
    balloonDarkHex: 0x14263c,
    balloonAccentHex: 0x7aa7d6,
    foilHex: 0xd4dce6,
    petalHex: 0x6ea1d6,
  },
];

export const BOUQUET_SIZES: Array<{
  size: BouquetSize;
  price: number;
  note: string;
  tag?: string;
  perStem: number;
}> = [
  { size: 1, price: 150, note: 'Single wrapped satin rose', perStem: 150 },
  { size: 5, price: 550, note: 'Petite hand-tied cluster', perStem: 110 },
  { size: 7, price: 700, note: 'Balanced gift arrangement', tag: 'Popular', perStem: 100 },
  { size: 10, price: 1000, note: 'Full luxury statement wrap', tag: 'Best value / stem', perStem: 100 },
];

export const BOUQUET_EXTRAS: BouquetExtra[] = [
  { id: 'glitters', name: 'Glitters', price: 50, detail: 'Shimmer dusting on petals' },
  { id: 'butterflies', name: 'Butterflies', price: 50, detail: 'Sheer / gold accent butterflies' },
  { id: 'note_ribbon', name: 'Note Ribbon', price: 50, detail: 'Printed satin message sash' },
  { id: 'card_letter', name: 'Card / Letter', price: 100, detail: 'Custom keepsake message card' },
];

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}

export function getBouquetUnitPrice(size: BouquetSize, extras: BouquetExtraId[]): number {
  const base = BOUQUET_SIZES.find((b) => b.size === size)?.price ?? 150;
  const extrasTotal = extras.reduce((sum, id) => {
    const found = BOUQUET_EXTRAS.find((e) => e.id === id);
    return sum + (found?.price ?? 0);
  }, 0);
  return base + extrasTotal;
}

export function buildWhatsAppUrl(
  items: BagItem[],
  themeName: string,
  eventDate: string,
  note: string,
): string {
  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const lines: string[] = [
    `Hello ${BUSINESS.name}, I would like to book:`,
    '',
  ];
  items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.quantity}x ${item.title} (${item.subtitle}) — ${formatKes(item.unitPrice * item.quantity)}`,
    );
  });
  lines.push('');
  lines.push(`Colour Theme: ${themeName}`);
  if (eventDate.trim()) {
    lines.push(`Event Date: ${eventDate.trim()}`);
  }
  if (note.trim()) {
    lines.push(`Custom Name / Notes: ${note.trim()}`);
  }
  lines.push(`Estimated Total: ${formatKes(total)}`);
  return `https://wa.me/${BUSINESS.whatsappDigits}?text=${encodeURIComponent(lines.join('\n'))}`;
}
