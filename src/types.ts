export type WorldId = 'arabic' | 'pixel' | 'anime' | 'classic';
export type PixelPetId = 'fox' | 'cat' | 'puppy' | 'bunny';
export type ScreenMode = 'buddy' | 'deck' | 'tasks' | 'media';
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

export interface ReservationRecord {
  name: string;
  contact: string;
  city: string;
  enclosure: EnclosureId;
  world: WorldId;
  code: string;
  slotNumber: number;
}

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
    descriptionAr: 'قوس أندلسي، مشربية، فانوس متأرجح، كوّة الدلّة، ومبخرة بدخان حي مع رفيقك بالغترة والعقال.',
    ambientHex: '#14B8A6',
    ambientSecondaryHex: '#D6A24C',
    accentHex: '#F0C77B',
    snackNameAr: 'شاي بالنعناع',
    snackEmoji: '🍵',
    ledHex: '#14B8A6',
  },
  {
    id: 'pixel',
    nameAr: 'الغرفة الدافئة 8-bit',
    tagAr: 'أجواء البكسل الحالمة',
    descriptionAr: 'مدفأة بلهب متحرك ومكتبة ونافذة متقلبة الطقس مع 4 حيوانات أليفة قابلة للتبديل في كل وقت.',
    ambientHex: '#F97316',
    ambientSecondaryHex: '#FBBF24',
    accentHex: '#FB923C',
    snackNameAr: 'كوكيز دافئ',
    snackEmoji: '🍪',
    ledHex: '#F97316',
  },
  {
    id: 'anime',
    nameAr: 'أنمي ساكورا',
    tagAr: 'إلهام طوكيو الهادئ',
    descriptionAr: 'سماء باستيل بنفسجية وبتلات ساكورا تتساقط بنعومة مع عيون لامعة وحركة شعر تفاعلية.',
    ambientHex: '#A855F7',
    ambientSecondaryHex: '#F472B6',
    accentHex: '#C084FC',
    snackNameAr: 'سوشي',
    snackEmoji: '🍣',
    ledHex: '#C084FC',
  },
  {
    id: 'classic',
    nameAr: 'موتشي الكلاسيكي',
    tagAr: 'لطافة خالصة',
    descriptionAr: 'عالم وردي دافئ بفقاعات تطفو وقطة موتشي بفيونكة أنيقة تمنح مكتبك طاقة مبهجة طوال اليوم.',
    ambientHex: '#EC4899',
    ambientSecondaryHex: '#FDA4AF',
    accentHex: '#F472B6',
    snackNameAr: 'كاتو الفراولة',
    snackEmoji: '🍰',
    ledHex: '#F472B6',
  },
];

export const PIXEL_PETS: { id: PixelPetId; nameAr: string; emoji: string }[] = [
  { id: 'fox', nameAr: 'ثعلب', emoji: '🦊' },
  { id: 'cat', nameAr: 'قطة', emoji: '🐱' },
  { id: 'puppy', nameAr: 'جرو', emoji: '🐶' },
  { id: 'bunny', nameAr: 'أرنب', emoji: '🐰' },
];

export const DECK_PROFILES: Record<DeckAppId, { name: string; badge: string; accent: string; buttons: DeckButtonSpec[] }> = {
  chrome: {
    name: 'Chrome',
    badge: 'متصفح الويب',
    accent: '#38BDF8',
    buttons: [
      { id: 'c1', label: 'تبويب جديد', sublabel: 'New Tab', color: '#0EA5E9', icon: '+', shortcut: 'Ctrl+T' },
      { id: 'c2', label: 'إغلاق', sublabel: 'Close', color: '#EF4444', icon: '×', shortcut: 'Ctrl+W' },
      { id: 'c3', label: 'إعادة فتح', sublabel: 'Reopen', color: '#14B8A6', icon: '↺', shortcut: 'Ctrl+Shift+T' },
      { id: 'c4', label: 'كتم تبويب', sublabel: 'Mute Tab', color: '#F59E0B', icon: '♪', shortcut: 'Alt+M' },
      { id: 'c5', label: 'أدوات مطور', sublabel: 'DevTools', color: '#6366F1', icon: '</>', shortcut: 'F12' },
      { id: 'c6', label: 'تصفح خفي', sublabel: 'Incognito', color: '#64748B', icon: '◉', shortcut: 'Ctrl+Shift+N' },
    ],
  },
  vscode: {
    name: 'VS Code',
    badge: 'بيئة البرمجة',
    accent: '#22D3EE',
    buttons: [
      { id: 'v1', label: 'تشغيل', sublabel: 'Run', color: '#10B981', icon: '▶', shortcut: 'F5' },
      { id: 'v2', label: 'طرفية', sublabel: 'Terminal', color: '#0EA5E9', icon: '>_', shortcut: 'Ctrl+`' },
      { id: 'v3', label: 'بحث شامل', sublabel: 'Search', color: '#F59E0B', icon: '⌕', shortcut: 'Ctrl+Shift+F' },
      { id: 'v4', label: 'تنسيق كود', sublabel: 'Format', color: '#8B5CF6', icon: '{}', shortcut: 'Shift+Alt+F' },
      { id: 'v5', label: 'لوحة أوامر', sublabel: 'Palette', color: '#14B8A6', icon: '⌘', shortcut: 'Ctrl+Shift+P' },
      { id: 'v6', label: 'مزامنة Git', sublabel: 'Commit', color: '#F97316', icon: '⎇', shortcut: 'Ctrl+Enter' },
    ],
  },
  premiere: {
    name: 'Premiere',
    badge: 'المونتاج والإخراج',
    accent: '#A855F7',
    buttons: [
      { id: 'p1', label: 'قص مشهد', sublabel: 'Razor', color: '#EC4899', icon: '✂', shortcut: 'C' },
      { id: 'p2', label: 'تحديد', sublabel: 'Select', color: '#8B5CF6', icon: '↖', shortcut: 'V' },
      { id: 'p3', label: 'تصدير', sublabel: 'Export', color: '#10B981', icon: '⤒', shortcut: 'Ctrl+M' },
      { id: 'p4', label: 'علامة', sublabel: 'Marker', color: '#F59E0B', icon: '⚑', shortcut: 'M' },
      { id: 'p5', label: 'تسريع 2×', sublabel: 'Shuttle', color: '#38BDF8', icon: '»', shortcut: 'L' },
      { id: 'p6', label: 'تراجع', sublabel: 'Undo', color: '#64748B', icon: '↶', shortcut: 'Ctrl+Z' },
    ],
  },
};

export const INITIAL_TASKS: TaskItem[] = [
  { id: 't1', text: 'إنهاء مراجعة تصميم الدفعة V1.1', done: true, tag: 'عتاد' },
  { id: 't2', text: 'جلسة تركيز بومودورو 25 دقيقة', done: false, tag: 'تركيز' },
  { id: 't3', text: 'مزامنة أيقونات Stream Deck عبر USB', done: false, tag: 'نظام' },
  { id: 't4', text: 'تحضير طلبات الدفعة التأسيسية (20)', done: false, tag: 'شحن' },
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
