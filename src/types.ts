export type WorldId = 'arabic' | 'classic' | 'anime' | 'pixel';
export type PixelPetId = 'fox' | 'cat';
export type ScreenMode =
  | 'face'
  | 'deck'
  | 'tasks'
  | 'media'
  | 'adhan'
  | 'hub'
  | 'pc'
  | 'weather'
  | 'calendar'
  | 'habits'
  | 'splash';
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
  previewImage: string;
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

export interface RealScreenItem {
  id: string;
  src: string;
  titleAr: string;
  captionAr: string;
  category: 'worlds' | 'system';
  tagAr: string;
  targetMode: ScreenMode;
  targetWorld?: WorldId;
  targetPet?: PixelPetId;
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

export const REAL_SCREENS: RealScreenItem[] = [
  // العوالم الأربعة (6 لقطات)
  {
    id: 'scr-02',
    src: './screens/02_world_arabic_happy.png',
    titleAr: 'المجلس العربي · سعيد',
    captionAr: 'شخصية المجلس بالغترة والعقال مع الفانوس والمشربية والدلّة وشريط البومودورو وموعد العصر 15:07.',
    category: 'worlds',
    tagAr: 'المجلس العربي',
    targetMode: 'face',
    targetWorld: 'arabic',
  },
  {
    id: 'scr-04',
    src: './screens/04_world_kawaii_happy.png',
    titleAr: 'موتشي الكلاسيكي · Kawaii',
    captionAr: 'مخلوق موتشي الكريمي بالفيونكة الوردية والفقاعات العائمة والعيون البنفسجية اللامعة.',
    category: 'worlds',
    tagAr: 'موتشي الكلاسيكي',
    targetMode: 'face',
    targetWorld: 'classic',
  },
  {
    id: 'scr-05',
    src: './screens/05_world_anime_happy.png',
    titleAr: 'أنمي ساكورا · Anime',
    captionAr: 'شخصية الأنمي بالشعر البنفسجي والعيون الزرقاء اللامعة وبتلات الساكورا والياقة المدرسية.',
    category: 'worlds',
    tagAr: 'أنمي ساكورا',
    targetMode: 'face',
    targetWorld: 'anime',
  },
  {
    id: 'scr-06',
    src: './screens/06_world_pixel_fox.png',
    titleAr: 'الغرفة الدافئة 8-bit · الثعلب',
    captionAr: 'غرفة بكسل دافئة كاملة بمدفأة مشتعلة ومكتبة كتب ونافذة سحب مع الثعلب الجالس.',
    category: 'worlds',
    tagAr: '8-bit · ثعلب',
    targetMode: 'face',
    targetWorld: 'pixel',
    targetPet: 'fox',
  },
  {
    id: 'scr-07',
    src: './screens/07_world_pixel_cat.png',
    titleAr: 'الغرفة الدافئة 8-bit · القطة',
    captionAr: 'نفس الغرفة الدافئة مع القطة الرمادية القابلة للتبديل لحظياً من التطبيق أو الجهاز.',
    category: 'worlds',
    tagAr: '8-bit · قطة',
    targetMode: 'face',
    targetWorld: 'pixel',
    targetPet: 'cat',
  },
  {
    id: 'scr-03',
    src: './screens/03_world_arabic_angry.png',
    titleAr: 'المجلس العربي · حالة الغضب',
    captionAr: 'تفاعل حي عند الإزعاج المتكرر: يتحول الجو والفانوس للأحمر ويظهر تعبير الغضب حتى تهدئته.',
    category: 'worlds',
    tagAr: 'تفاعل حي',
    targetMode: 'face',
    targetWorld: 'arabic',
  },
  // شاشات الإنتاجية والنظام (10 لقطات)
  {
    id: 'scr-01',
    src: './screens/01_splash_nawah.png',
    titleAr: 'شاشة الإقلاع · EDITION 1.1',
    captionAr: 'شاشة الترحيب الفاخرة بشعار نواة الذهبي عند توصيل كابل USB-C.',
    category: 'system',
    tagAr: 'إقلاع النظام',
    targetMode: 'splash',
  },
  {
    id: 'scr-08',
    src: './screens/08_screen_stream_deck.png',
    titleAr: 'ستريم ديك الذكي',
    captionAr: '6 أزرار عربية كبيرة (تشغيل، كتم، نسخ، لصق، لقطة، يوتيوب) مع مؤشر CPU/RAM وأسهم الصفحات.',
    category: 'system',
    tagAr: 'Stream Deck',
    targetMode: 'deck',
  },
  {
    id: 'scr-09',
    src: './screens/09_screen_tasks_usb.png',
    titleAr: 'مهام اليوم عبر USB',
    captionAr: 'قائمة مهام عربية واضحة تلمسها للتأشير والشطب الفوري بالفيروزي ومزامنتها مع الكمبيوتر.',
    category: 'system',
    tagAr: 'مهام USB',
    targetMode: 'tasks',
  },
  {
    id: 'scr-10',
    src: './screens/10_screen_media_controls.png',
    titleAr: 'الوسائط والتحكم بالصوت',
    captionAr: 'عنوان عربي وشريط تقدم مع 5 أزرار لمس مريحة (خفض، سابق، إيقاف، تالي، رفع) وزر كتم.',
    category: 'system',
    tagAr: 'وسائط وصوت',
    targetMode: 'media',
  },
  {
    id: 'scr-11',
    src: './screens/11_screen_hub_menu.png',
    titleAr: 'القائمة الرئيسية العربية',
    captionAr: 'تجربة 4 في 1 واضحة للانتقال السريع بين ستريم ديك، البومودورو، ساعة الأذان، وشاشة الكمبيوتر.',
    category: 'system',
    tagAr: 'القائمة Hub',
    targetMode: 'hub',
  },
  {
    id: 'scr-12',
    src: './screens/12_screen_adhan_clock.png',
    titleAr: 'ساعة الأذان ومواقيت الصلاة',
    captionAr: 'ساعة رقمية كبيرة مع عداد تنازلي للصلاة القادمة وجدول الصلوات الخمس بالعربية.',
    category: 'system',
    tagAr: 'ساعة الأذان',
    targetMode: 'adhan',
  },
  {
    id: 'scr-13',
    src: './screens/13_screen_pc_stats.png',
    titleAr: 'إحصائيات الكمبيوتر الحية',
    captionAr: 'مراقبة المعالج والذاكرة والشبكة عبر USB-C مع منحنى حي فوري الأداء.',
    category: 'system',
    tagAr: 'أداء النظام',
    targetMode: 'pc',
  },
  {
    id: 'scr-14',
    src: './screens/14_screen_weather.png',
    titleAr: 'الطقس وتوقعات 3 أيام',
    captionAr: 'درجة الحرارة الحالية وحالة الطقس وتوقعات الأيام الثلاثة القادمة بالعربية.',
    category: 'system',
    tagAr: 'الطقس',
    targetMode: 'weather',
  },
  {
    id: 'scr-15',
    src: './screens/15_screen_calendar.png',
    titleAr: 'التقويم والمواعيد اليومية',
    captionAr: 'استعراض جدول مواعيدك اليومية المرتبط بتقويم Google / Apple / Outlook.',
    category: 'system',
    tagAr: 'التقويم',
    targetMode: 'calendar',
  },
  {
    id: 'scr-16',
    src: './screens/16_screen_today_habits.png',
    titleAr: 'الربط والعادات اليومية',
    captionAr: 'متابعة السلسلة اليومية (Streak) وحالة الاتصال والعادات المنجزة في لمحة واحدة.',
    category: 'system',
    tagAr: 'العادات اليومية',
    targetMode: 'habits',
  },
];

export const SCREEN_IMAGE_PATHS = {
  splash: './screens/01_splash_nawah.png',
  arabicHappy: './screens/02_world_arabic_happy.png',
  arabicAngry: './screens/03_world_arabic_angry.png',
  classic: './screens/04_world_kawaii_happy.png',
  anime: './screens/05_world_anime_happy.png',
  pixelFox: './screens/06_world_pixel_fox.png',
  pixelCat: './screens/07_world_pixel_cat.png',
  deck: './screens/08_screen_stream_deck.png',
  tasks: './screens/09_screen_tasks_usb.png',
  media: './screens/10_screen_media_controls.png',
  hub: './screens/11_screen_hub_menu.png',
  adhan: './screens/12_screen_adhan_clock.png',
  pc: './screens/13_screen_pc_stats.png',
  weather: './screens/14_screen_weather.png',
  calendar: './screens/15_screen_calendar.png',
  habits: './screens/16_screen_today_habits.png',
} as const;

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
      'شخصية المجلس بالغترة والعقال مع الفانوس والمشربية والدلّة وشريط البومودورو وموعد الصلاة القادمة.',
    previewImage: SCREEN_IMAGE_PATHS.arabicHappy,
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
      'مخلوق موتشي الكريمي بالفيونكة الوردية والفقاعات العائمة والعيون البنفسجية اللامعة.',
    previewImage: SCREEN_IMAGE_PATHS.classic,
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
      'شعر بنفسجي متدرج بربطتين ورديتين، عيون زرقاء فيروزية لامعة، وبدلة مدرسية بياقة بيضاء.',
    previewImage: SCREEN_IMAGE_PATHS.anime,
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
      'غرفة بكسل دافئة بمدفأة مشتعلة ومكتبة كتب ونافذة سحب مع خيار التبديل بين الثعلب والقطة.',
    previewImage: SCREEN_IMAGE_PATHS.pixelFox,
    ambientHex: '#F97316',
    ambientSecondaryHex: '#FBBF24',
    accentHex: '#FFB048',
    snackNameAr: 'كوكيز دافئ',
    snackEmoji: '🍪',
    ledHex: '#FFB048',
  },
];

export const PIXEL_PETS: { id: PixelPetId; nameAr: string; emoji: string; image: string }[] = [
  { id: 'fox', nameAr: 'ثعلب', emoji: '🦊', image: SCREEN_IMAGE_PATHS.pixelFox },
  { id: 'cat', nameAr: 'قطة', emoji: '🐱', image: SCREEN_IMAGE_PATHS.pixelCat },
];

export const DECK_KEY_LABELS = [
  { label: 'تشغيل / إيقاف', shortcut: 'Play / Pause' },
  { label: 'كتم الصوت', shortcut: 'Mute' },
  { label: 'نسخ', shortcut: 'Ctrl+C' },
  { label: 'لصق', shortcut: 'Ctrl+V' },
  { label: 'لقطة شاشة', shortcut: 'Win+Shift+S' },
  { label: 'يوتيوب', shortcut: 'YouTube' },
];

export const INITIAL_TASKS: TaskItem[] = [
  { id: 't1', text: 'مراجعة تصميم غلاف نواة 3D', done: true, tag: 'عتاد' },
  { id: 't2', text: 'جلسة تركيز بومودورو 25 دقيقة', done: true, tag: 'تركيز' },
  { id: 't3', text: 'تجهيز أزرار ستريم ديك', done: false, tag: 'نظام' },
  { id: 't4', text: 'تحضير الدفعة التأسيسية (20)', done: false, tag: 'شحن' },
];

export const TRACKS = [
  { title: 'تلاوة هادئة للتركيز والعمل', artist: 'نواة · قائمة التركيز اليومي' },
  { title: 'ليل المدينة · لو فاي', artist: 'مساء البرمجة · 2026' },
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
