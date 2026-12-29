export type WorldId = 'arabic' | 'pixel' | 'anime' | 'classic';
export type PixelPetId = 'fox' | 'cat' | 'puppy' | 'bunny';
export type ScreenMode = 'face' | 'deck' | 'tasks' | 'media';
export type EnclosureId = 'obsidian' | 'ivory' | 'titanium';
export type EnvironmentMode = 'desk' | 'studio';
export type DeckAppId = 'chrome' | 'vscode' | 'premiere';
export type MoodState = 'happy' | 'love' | 'angry' | 'bored' | 'eating';

export interface EnclosurePreset {
  id: EnclosureId;
  nameAr: string;
  subtitleAr: string;
  bodyHex: string;
  bodyDarkHex: string;
  bezelHex: string;
  bezelRoughness: number;
  bezelMetalness: number;
  swatchBody: string;
  swatchBezel: string;
}

export interface WorldPreset {
  id: WorldId;
  nameAr: string;
  tagAr: string;
  descriptionAr: string;
  ambientHex: string;
  ambientSecondaryHex: string;
  accentHex: string;
  snackNameAr: string;
  snackEmoji: string;
  ledHex: string;
}

export interface TaskItem {
  id: string;
  text: string;
  done: boolean;
  tag: string;
}

export interface DeckButtonSpec {
  id: string;
  label: string;
  sublabel: string;
  color: string;
  icon: string;
  shortcut: string;
}

export interface MediaState {
  title: string;
  artist: string;
  playing: boolean;
  volume: number;
  muted: boolean;
  silentMode: boolean;
  progress: number;
  trackIndex: number;
}

export interface PomoState {
  running: boolean;
  secondsLeft: number;
  totalSeconds: number;
  phase: 'focus' | 'break';
}

export interface ExplodedLayerInfo {
  id: string;
  nameAr: string;
  spec: string;
  descriptionAr: string;
  offsetZ: number;
}

export interface RealPhotoItem {
  id: string;
  src: string;
  titleAr: string;
  captionAr: string;
  tagAr: string;
}

export interface ReservationRecord {
  name: string;
  contact: string;
  city: string;
  enclosure: EnclosureId;
  world: WorldId;
  quantity: number;
  notes: string;
  code: string;
  slotNumber: number;
  emailSent: boolean;
  emailMessage: string;
  whatsappUrl: string;
}

export const REAL_PHOTOS: RealPhotoItem[] = [
  {
    id: 'real-01',
    src: './images/nawah-real-01.jpg',
    titleAr: 'شاشة المجلس العربي الحقيقية على لوحة V1.1',
    captionAr:
      'لقطة حقيقية غير معدّلة من لوحة ESP32 بشاشة لمس 2.8" تعرض شخصية المجلس العربي بالغترة والعقال، شارة مستوى 30، الساعة 20:35، موعد الفجر 06:07، مؤقت 7-Segment والأزرار الكبسولية الخمسة.',
    tagAr: 'اختبار فعلي · V1.1',
  },
];

export const ENCLOSURES: EnclosurePreset[] = [
  {
    id: 'obsidian',
    nameAr: 'أسود بركاني',
    subtitleAr: 'هيكل مطفي + إطار نحاسي',
    bodyHex: '#141820',
    bodyDarkHex: '#0C0F15',
    bezelHex: '#D6A24C',
    bezelRoughness: 0.24,
    bezelMetalness: 0.92,
    swatchBody: '#141820',
    swatchBezel: '#D6A24C',
  },
  {
    id: 'ivory',
    nameAr: 'عاجي سيراميك',
    subtitleAr: 'هيكل رملي + إطار برونزي',
    bodyHex: '#EFEBE2',
    bodyDarkHex: '#D8D2C6',
    bezelHex: '#D4A383',
    bezelRoughness: 0.28,
    bezelMetalness: 0.85,
    swatchBody: '#EFEBE2',
    swatchBezel: '#D4A383',
  },
  {
    id: 'titanium',
    nameAr: 'تيتانيوم أزرق',
    subtitleAr: 'هيكل معدني + إطار سماوي',
    bodyHex: '#1B283C',
    bodyDarkHex: '#111A28',
    bezelHex: '#38BDF8',
    bezelRoughness: 0.22,
    bezelMetalness: 0.88,
    swatchBody: '#1B283C',
    swatchBezel: '#38BDF8',
  },
];

export const WORLDS: WorldPreset[] = [
  {
    id: 'arabic',
    nameAr: 'المجلس العربي',
    tagAr: 'الأصالة والدفء',
    descriptionAr:
      'خلفية تركوازية بنجوم خفيفة، زينة مثلثات، مشربية مقوّسة، فانوس متأرجح، كوّة الدلّة والمبخرة، ورفيقك بالغترة والعقال.',
    ambientHex: '#14B8A6',
    ambientSecondaryHex: '#D6A24C',
    accentHex: '#F4C458',
    snackNameAr: 'شاي بالنعناع',
    snackEmoji: '🍵',
    ledHex: '#14B8A6',
  },
  {
    id: 'classic',
    nameAr: 'موتشي الكلاسيكي',
    tagAr: 'لطافة Kawaii دافئة',
    descriptionAr:
      'مخلوق موتشي كريمي دافئ بفيونكة وردية، عيون بنفسجية متدرجة بـ 3 طبقات ولمعات بيضاء، وفقاعات تطفو على خلفية خوخية وردية.',
    ambientHex: '#EC4899',
    ambientSecondaryHex: '#FFCDDE',
    accentHex: '#EE6094',
    snackNameAr: 'كاتو الفراولة',
    snackEmoji: '🍰',
    ledHex: '#EE6094',
  },
  {
    id: 'anime',
    nameAr: 'أنمي ساكورا',
    tagAr: 'إلهام طوكيو الهادئ',
    descriptionAr:
      'شعر بنفسجي متدرج بربطتين ورديتين وخصلة آهوج، بدلة مدرسية كحلية، عيون زرقاء فيروزية لامعة وبتلات ساكورا متساقطة.',
    ambientHex: '#8664E2',
    ambientSecondaryHex: '#D4DEFF',
    accentHex: '#A78BFA',
    snackNameAr: 'سوشي',
    snackEmoji: '🍣',
    ledHex: '#8664E2',
  },
  {
    id: 'pixel',
    nameAr: 'الغرفة الدافئة 8-bit',
    tagAr: 'أجواء البكسل الحالمة',
    descriptionAr:
      'غرفة بكسل دافئة بمدفأة طوب مشتعلة ومكتبة كتب ونافذة متقلبة الطقس مع 4 حيوانات أليفة كاملة الجسم (ثعلب، قطة، جرو، أرنب).',
    ambientHex: '#F97316',
    ambientSecondaryHex: '#FBBF24',
    accentHex: '#FFB048',
    snackNameAr: 'كوكيز دافئ',
    snackEmoji: '🍪',
    ledHex: '#FFB048',
  },
];

export const PIXEL_PETS: { id: PixelPetId; nameAr: string; emoji: string }[] = [
  { id: 'fox', nameAr: 'ثعلب', emoji: '🦊' },
  { id: 'cat', nameAr: 'قطة', emoji: '🐱' },
  { id: 'puppy', nameAr: 'جرو', emoji: '🐶' },
  { id: 'bunny', nameAr: 'أرنب', emoji: '🐰' },
];

export const DECK_PROFILES: Record<
  DeckAppId,
  { name: string; badge: string; accent: string; pages: [DeckButtonSpec[], DeckButtonSpec[]] }
> = {
  chrome: {
    name: 'Chrome',
    badge: 'متصفح الويب',
    accent: '#38BDF8',
    pages: [
      [
        { id: 'c1', label: 'تبويب جديد', sublabel: 'New Tab', color: '#0EA5E9', icon: '+', shortcut: 'Ctrl+T' },
        { id: 'c2', label: 'إغلاق', sublabel: 'Close', color: '#EF4444', icon: '×', shortcut: 'Ctrl+W' },
        { id: 'c3', label: 'إعادة فتح', sublabel: 'Reopen', color: '#14B8A6', icon: '↺', shortcut: 'Ctrl+Shift+T' },
        { id: 'c4', label: 'كتم تبويب', sublabel: 'Mute Tab', color: '#F59E0B', icon: '♪', shortcut: 'Alt+M' },
        { id: 'c5', label: 'أدوات مطور', sublabel: 'DevTools', color: '#6366F1', icon: '</>', shortcut: 'F12' },
        { id: 'c6', label: 'تصفح خفي', sublabel: 'Incognito', color: '#64748B', icon: '◉', shortcut: 'Ctrl+Shift+N' },
      ],
      [
        { id: 'c7', label: 'تحديث', sublabel: 'Reload', color: '#0EA5E9', icon: '⟳', shortcut: 'Ctrl+R' },
        { id: 'c8', label: 'مفضلة', sublabel: 'Bookmark', color: '#F59E0B', icon: '★', shortcut: 'Ctrl+D' },
        { id: 'c9', label: 'التنزيلات', sublabel: 'Downloads', color: '#10B981', icon: '↓', shortcut: 'Ctrl+J' },
        { id: 'c10', label: 'السجل', sublabel: 'History', color: '#8B5CF6', icon: '◷', shortcut: 'Ctrl+H' },
        { id: 'c11', label: 'تكبير', sublabel: 'Zoom In', color: '#14B8A6', icon: '⊕', shortcut: 'Ctrl++' },
        { id: 'c12', label: 'ملء الشاشة', sublabel: 'Fullscreen', color: '#64748B', icon: '⛶', shortcut: 'F11' },
      ],
    ],
  },
  vscode: {
    name: 'VS Code',
    badge: 'بيئة البرمجة',
    accent: '#22D3EE',
    pages: [
      [
        { id: 'v1', label: 'تشغيل', sublabel: 'Run', color: '#10B981', icon: '▶', shortcut: 'F5' },
        { id: 'v2', label: 'طرفية', sublabel: 'Terminal', color: '#0EA5E9', icon: '>_', shortcut: 'Ctrl+`' },
        { id: 'v3', label: 'بحث شامل', sublabel: 'Search', color: '#F59E0B', icon: '⌕', shortcut: 'Ctrl+Shift+F' },
        { id: 'v4', label: 'تنسيق كود', sublabel: 'Format', color: '#8B5CF6', icon: '{}', shortcut: 'Shift+Alt+F' },
        { id: 'v5', label: 'لوحة أوامر', sublabel: 'Palette', color: '#14B8A6', icon: '⌘', shortcut: 'Ctrl+Shift+P' },
        { id: 'v6', label: 'مزامنة Git', sublabel: 'Commit', color: '#F97316', icon: '⎇', shortcut: 'Ctrl+Enter' },
      ],
      [
        { id: 'v7', label: 'فتح ملف', sublabel: 'Quick Open', color: '#22D3EE', icon: '▤', shortcut: 'Ctrl+P' },
        { id: 'v8', label: 'شريط جانبي', sublabel: 'Sidebar', color: '#64748B', icon: '◧', shortcut: 'Ctrl+B' },
        { id: 'v9', label: 'تعليق سطر', sublabel: 'Comment', color: '#F59E0B', icon: '//', shortcut: 'Ctrl+/' },
        { id: 'v10', label: 'تقسيم محرر', sublabel: 'Split', color: '#8B5CF6', icon: '◫', shortcut: 'Ctrl+\\' },
        { id: 'v11', label: 'إيقاف تصحيح', sublabel: 'Stop', color: '#EF4444', icon: '■', shortcut: 'Shift+F5' },
        { id: 'v12', label: 'حفظ الكل', sublabel: 'Save All', color: '#10B981', icon: '⤓', shortcut: 'Ctrl+K S' },
      ],
    ],
  },
  premiere: {
    name: 'Premiere',
    badge: 'المونتاج والإخراج',
    accent: '#A855F7',
    pages: [
      [
        { id: 'p1', label: 'قص مشهد', sublabel: 'Razor', color: '#EC4899', icon: '✂', shortcut: 'C' },
        { id: 'p2', label: 'تحديد', sublabel: 'Select', color: '#8B5CF6', icon: '↖', shortcut: 'V' },
        { id: 'p3', label: 'تصدير', sublabel: 'Export', color: '#10B981', icon: '⤒', shortcut: 'Ctrl+M' },
        { id: 'p4', label: 'علامة', sublabel: 'Marker', color: '#F59E0B', icon: '⚑', shortcut: 'M' },
        { id: 'p5', label: 'تسريع 2×', sublabel: 'Shuttle', color: '#38BDF8', icon: '»', shortcut: 'L' },
        { id: 'p6', label: 'تراجع', sublabel: 'Undo', color: '#64748B', icon: '↶', shortcut: 'Ctrl+Z' },
      ],
      [
        { id: 'p7', label: 'معالجة مقطع', sublabel: 'Render', color: '#10B981', icon: '◆', shortcut: 'Enter' },
        { id: 'p8', label: 'وصلة صوت', sublabel: 'Mute Track', color: '#EF4444', icon: '♪', shortcut: 'Shift+M' },
        { id: 'p9', label: 'بداية تايم', sublabel: 'Home', color: '#38BDF8', icon: '|◀', shortcut: 'Home' },
        { id: 'p10', label: 'تكبير خط', sublabel: 'Timeline+', color: '#8B5CF6', icon: '⊕', shortcut: '=' },
        { id: 'p11', label: 'ربط صوت', sublabel: 'Link', color: '#F59E0B', icon: '∞', shortcut: 'Ctrl+L' },
        { id: 'p12', label: 'حفظ مشروع', sublabel: 'Save', color: '#14B8A6', icon: '⤓', shortcut: 'Ctrl+S' },
      ],
    ],
  },
};

export const INITIAL_TASKS: TaskItem[] = [
  { id: 't1', text: 'مراجعة تصميم الدفعة الأولى', done: true, tag: 'عتاد' },
  { id: 't2', text: 'جلسة تركيز بومودورو 25 دقيقة', done: false, tag: 'تركيز' },
  { id: 't3', text: 'مزامنة أزرار ستريم ديك عبر USB', done: false, tag: 'نظام' },
  { id: 't4', text: 'تجهيز شحنات المؤسسين', done: false, tag: 'شحن' },
];

export const TRACKS = [
  { title: 'موسيقى تركيز · هادئ', artist: 'استوديو نواة — لوفاي عربي' },
  { title: 'ليل المدينة · نيون', artist: 'مساء البرمجة · 2026' },
  { title: 'نسيم الأندلس · عود', artist: 'جلسة المجلس الهادئة' },
];

export const EXPLODED_LAYERS: ExplodedLayerInfo[] = [
  {
    id: 'bezel',
    nameAr: 'الإطار النحاسي الخارجي',
    spec: '4-Bar CNC Frame · 96 × 66 mm',
    descriptionAr: 'مبني من 4 قضبان منفصلة تحيط بمحيط الشاشة بدقة صفر تداخل (Zero Z-Fighting) لمنح الشاشة نقاءً كاملاً من كل زاوية.',
    offsetZ: 0.92,
  },
  {
    id: 'screen',
    nameAr: 'شاشة اللمس 2.8 بوصة',
    spec: '2.8" IPS/TFT · Live Touch · 30 FPS',
    descriptionAr: 'شاشة عرض ساطعة عالية التباين تعرض العوالم الأربعة، ستريم ديك التفاعلي، المهام، ومواقيت الصلاة بوضوح فائق.',
    offsetZ: 0.46,
  },
  {
    id: 'pcb',
    nameAr: 'لوحة ESP32 الرئيسية',
    spec: 'Dual-Core 240MHz · CH340 USB-C',
    descriptionAr: 'عقل الجهاز المدمج مع ذاكرة فلاش للأيقونات والخطوط، وحدة صوت بيزو داخلية، وشريحة اتصال USB-C سريعة الاستجابة.',
    offsetZ: 0.0,
  },
  {
    id: 'shell',
    nameAr: 'الغلاف الخلفي المطبوع 3D',
    spec: 'Matte Finish · 15° Ergonomic Tilt',
    descriptionAr: 'طباعة صناعية مطفية عالية الكثافة مع فتحات تهوية خلفية مدروسة، منفذ USB-C غائر، وزاوية ميل 15° مثالية للعين.',
    offsetZ: -0.58,
  },
  {
    id: 'stylus',
    nameAr: 'قلم اللمس الجانبي',
    spec: 'Precision Clip-On Stylus',
    descriptionAr: 'قلم لمس متوازن يثبت بمشبك جانبي مدمج في الهيكل للوصول السريع أثناء استخدام القوائم الدقيقة أو التأشير على المهام.',
    offsetZ: 0.25,
  },
];

export const INITIAL_REMAINING_UNITS = 7;
export const TOTAL_FOUNDERS_UNITS = 20;
export const WHATSAPP_NUMBER = '963967298904';
export const RESERVATION_EMAIL = 'dahdoohsami@gmail.com';
