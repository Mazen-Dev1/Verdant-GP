export type LanguageId = 'en' | 'ar' | 'fr' | 'es' | 'de' | 'tr' | 'pt' | 'ru';

export interface LanguageOption {
  id: LanguageId;
  label: string;
  short: string;
  rtl: boolean;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: 'ar', label: 'العربية', short: 'AR', rtl: true },
  { id: 'en', label: 'English', short: 'EN', rtl: false },
  { id: 'fr', label: 'Français', short: 'FR', rtl: false },
  { id: 'es', label: 'Español', short: 'ES', rtl: false },
  { id: 'de', label: 'Deutsch', short: 'DE', rtl: false },
  { id: 'tr', label: 'Türkçe', short: 'TR', rtl: false },
  { id: 'pt', label: 'Português', short: 'PT', rtl: false },
  { id: 'ru', label: 'Русский', short: 'RU', rtl: false },
];

export function isRtlLanguage(lang: LanguageId): boolean {
  return lang === 'ar';
}

export interface Translations {
  // Title & Common
  wins: string;
  finishes: string;
  deaths: string;
  today: string;
  worldMod: string;
  multiplayer: string;
  party: string;
  shop: string;
  settings: string;
  fly: string;
  lobby: string;
  nameTagPlaceholder: string;
  close: string;
  done: string;
  reset: string;
  restart: string;
  resume: string;
  paused: string;
  mainMenu: string;
  respawnR: string;
  leftFlightZone: string;
  returningToMenu: string;

  // HUD
  lap: string;
  gate: string;
  best: string;
  afterburner: string;
  cooldown: string;
  boostReady: string;
  boost: string;
  on: string;
  wait: string;
  leavingAirspace: string;
  wrongWay: string;
  flyBanner: string;
  slideHint: string;
  camChase: string;
  camClose: string;
  camOverhead: string;

  // Results
  victory1st: string;
  placeFinish: string;
  totalTime: string;
  newBest: string;
  flyingStatus: string;
  partyLobby: string;
  racePartyAgain: string;
  raceAgain: string;

  // Settings Drawer
  tabGraphics: string;
  tabControls: string;
  tabWorlds: string;
  tabAudio: string;
  languageLabel: string;
  polyTierLabel: string;
  renderResLabel: string;
  shadowsLabel: string;
  surfaceShadersLabel: string;
  sceneryDensityLabel: string;
  cloudsLabel: string;
  colorGradingLabel: string;
  weatherLabel: string;
  weatherClear: string;
  weatherMist: string;
  weatherRain: string;
  bloomLabel: string;
  bloomDesc: string;
  motionBlurLabel: string;
  motionBlurDesc: string;
  dynamicFovLabel: string;
  dynamicFovDesc: string;
  fpsCounterLabel: string;
  fpsCounterDesc: string;
  pilotNameLabel: string;
  controlModeLabel: string;
  modeSlide: string;
  modeJoystick: string;
  modeKeysOnly: string;
  cameraViewLabel: string;
  sensitivityLabel: string;
  autopilotLabel: string;
  autopilotDesc: string;
  assistLabel: string;
  assistDesc: string;
  invertPitchLabel: string;
  invertPitchDesc: string;
  hudLayoutLabel: string;
  hudFull: string;
  hudCompact: string;
  hudMin: string;
  speedUnitLabel: string;
  minimapLabel: string;
  minimapDesc: string;
  controlsHintLabel: string;
  controlsHintDesc: string;
  lockHudLabel: string;
  lockHudDesc: string;
  worldsHeader: string;
  worldsCountSuffix: string;
  searchWorldsPlaceholder: string;
  allFilter: string;
  mapsHeader: string;
  mapsCountSuffix: string;
  raceLapsLabel: string;
  aiOpponentsLabel: string;
  solo: string;
  aiDifficultyLabel: string;
  diffEasy: string;
  diffMedium: string;
  diffHard: string;
  soundFxLabel: string;
  soundFxDesc: string;
  masterVolumeLabel: string;
  showMore: string;

  // Shop Modal
  hangarTitle: string;
  jetsUnlocked: string;
  tabCoins: string;
  tabAds: string;
  tabMissions: string;
  tabDaily: string;
  searchJetsPlaceholder: string;
  filterAll: string;
  filterFree: string;
  filterOwned: string;
  filterLocked: string;
  filterReady: string;
  filterDone: string;
  equipped: string;
  equip: string;
  coinsWord: string;
  noJetsMatch: string;
  freeBonusCoins: string;
  freeBonusCoinsDesc: string;
  watchAd120: string;
  loading: string;
  watch: string;
  claim: string;
  inProgress: string;
  dailyRewardsTitle: string;
  dailyReady: string;
  dailyTomorrow: string;
  claimDay: string;
  dayWord: string;
  locked: string;
  sponsorClip: string;
  cancel: string;

  // Party Modal
  partyTitle: string;
  partySubtitle: string;
  yourNameTag: string;
  createParty: string;
  createPartyDesc: string;
  joinParty: string;
  joinPartyDesc: string;
  enterCodePlaceholder: string;
  joinRoom: string;
  sharePartyCode: string;
  copyCode: string;
  copied: string;
  routeAndConditions: string;
  connectedPilots: string;
  youWord: string;
  leaveParty: string;
  launchPartyRace: string;
  waitingForHost: string;

  // Crash localization by surfaceType
  crashWaterTitle: string;
  crashWaterSub: string;
  crashWaterWarn: string;
  crashLavaTitle: string;
  crashLavaSub: string;
  crashLavaWarn: string;
  crashAcidTitle: string;
  crashAcidSub: string;
  crashAcidWarn: string;
  crashIceTitle: string;
  crashIceSub: string;
  crashIceWarn: string;
  crashCyberTitle: string;
  crashCyberSub: string;
  crashCyberWarn: string;
  crashMountainTitle: string;
  crashMountainSub: string;
  crashMountainWarn: string;
}

const EN: Translations = {
  wins: 'Wins',
  finishes: 'Finishes',
  deaths: 'Deaths',
  today: 'Today',
  worldMod: 'World Mod',
  multiplayer: 'Multiplayer',
  party: 'Party',
  shop: 'Shop',
  settings: 'Settings',
  fly: 'Fly',
  lobby: 'Lobby',
  nameTagPlaceholder: 'Name Tag',
  close: 'Close',
  done: 'Done',
  reset: 'Reset',
  restart: 'Restart',
  resume: 'Resume',
  paused: 'Paused',
  mainMenu: 'Main Menu',
  respawnR: 'Respawn (R)',
  leftFlightZone: 'Left flight zone',
  returningToMenu: 'Returning to main menu',

  lap: 'Lap',
  gate: 'Gate',
  best: 'Best',
  afterburner: 'Afterburner',
  cooldown: 'Cooldown',
  boostReady: 'Boost Ready',
  boost: 'Boost',
  on: 'ON',
  wait: 'Wait',
  leavingAirspace: 'Leaving airspace — turn back',
  wrongWay: 'Wrong way',
  flyBanner: 'FLY!',
  slideHint: 'Slide anywhere to steer',
  camChase: 'Chase',
  camClose: 'Close',
  camOverhead: 'Overhead',

  victory1st: '1st Place Victory',
  placeFinish: 'Place Finish',
  totalTime: 'Total Time',
  newBest: 'New Best',
  flyingStatus: 'Flying',
  partyLobby: 'Party Lobby',
  racePartyAgain: 'Race Party Again',
  raceAgain: 'Race Again',

  tabGraphics: 'Graphics',
  tabControls: 'Controls',
  tabWorlds: 'Worlds',
  tabAudio: 'Audio',
  languageLabel: 'Language',
  polyTierLabel: 'Poly & Performance Tier',
  renderResLabel: 'Render Resolution',
  shadowsLabel: 'Dynamic Shadows',
  surfaceShadersLabel: 'Surface Shaders',
  sceneryDensityLabel: 'Scenery Density',
  cloudsLabel: 'Volumetric Clouds',
  colorGradingLabel: 'Color Grading',
  weatherLabel: 'Atmosphere Weather',
  weatherClear: 'Clear Sky',
  weatherMist: 'Ambient Mist',
  weatherRain: 'Storm Rain',
  bloomLabel: 'Bloom Glow',
  bloomDesc: 'Soft sunlight & twin afterburner glow',
  motionBlurLabel: 'Motion Blur',
  motionBlurDesc: 'Radial speed blur at high velocity',
  dynamicFovLabel: 'Dynamic Speed FOV',
  dynamicFovDesc: 'Wider camera view during boost bursts',
  fpsCounterLabel: 'FPS Counter',
  fpsCounterDesc: 'Compact live frame rate readout',
  pilotNameLabel: 'Pilot Name Tag',
  controlModeLabel: 'Touch Control Mode',
  modeSlide: 'Slide',
  modeJoystick: 'Joystick',
  modeKeysOnly: 'Keys Only',
  cameraViewLabel: 'Camera View',
  sensitivityLabel: 'Control Sensitivity',
  autopilotLabel: 'Autopilot (Hands-Free)',
  autopilotDesc: 'Flies along the course to finish when you let go; crashes still apply',
  assistLabel: 'Easy Flight Assist',
  assistDesc: 'Gentle optional guidance near course gates',
  invertPitchLabel: 'Invert Up / Down',
  invertPitchDesc: 'Pull down to climb like a classic yoke',
  hudLayoutLabel: 'HUD Layout',
  hudFull: 'Full',
  hudCompact: 'Compact',
  hudMin: 'Min',
  speedUnitLabel: 'Speed Unit',
  minimapLabel: 'Airspace Mini-Map',
  minimapDesc: 'Show course route, jets & outer boundary',
  controlsHintLabel: 'Controls Hint',
  controlsHintDesc: 'Show subtle flight hint when flying',
  lockHudLabel: 'Lock HUD Controls',
  lockHudDesc: 'Hide quick icons while flying (toggle with H)',
  worldsHeader: 'World Modes & Environments',
  worldsCountSuffix: 'Worlds',
  searchWorldsPlaceholder: 'Search 50 worlds...',
  allFilter: 'All',
  mapsHeader: 'Open-World Flight Maps',
  mapsCountSuffix: 'Maps',
  raceLapsLabel: 'Race Laps',
  aiOpponentsLabel: 'AI Opponents',
  solo: 'Solo',
  aiDifficultyLabel: 'AI Difficulty',
  diffEasy: 'Easy',
  diffMedium: 'Medium',
  diffHard: 'Hard',
  soundFxLabel: 'Sound Effects',
  soundFxDesc: 'Jet turbine hum, rings, coins, boost & lap chimes',
  masterVolumeLabel: 'Master Volume',
  showMore: 'Show More',

  hangarTitle: 'Hangar & Shop',
  jetsUnlocked: 'Jets Unlocked',
  tabCoins: 'Coins',
  tabAds: 'Ads',
  tabMissions: 'Missions',
  tabDaily: 'Daily',
  searchJetsPlaceholder: 'Search F-1 to F-500, name or tier...',
  filterAll: 'All',
  filterFree: 'Free',
  filterOwned: 'Owned',
  filterLocked: 'Locked',
  filterReady: 'Ready',
  filterDone: 'Done',
  equipped: 'Equipped',
  equip: 'Equip',
  coinsWord: 'Coins',
  noJetsMatch: 'No jets match this filter.',
  freeBonusCoins: 'Free Bonus Coins',
  freeBonusCoinsDesc: 'Watch a short rewarded ad to earn +120 Coins anytime',
  watchAd120: 'Watch Ad (+120)',
  loading: 'Loading...',
  watch: 'Watch',
  claim: 'Claim',
  inProgress: 'In Progress',
  dailyRewardsTitle: '7-Day Login Rewards',
  dailyReady: 'reward is ready to claim',
  dailyTomorrow: 'Come back tomorrow for the next reward',
  claimDay: 'Claim Day',
  dayWord: 'Day',
  locked: 'Locked',
  sponsorClip: 'Sponsor Reward Clip',
  cancel: 'Cancel',

  partyTitle: 'Multiplayer Party',
  partySubtitle: "Create a party code or enter a friend's code to fly together",
  yourNameTag: 'Your Name Tag',
  createParty: 'Create Party',
  createPartyDesc: 'Start a private flight room and share the 6-character code with friends.',
  joinParty: 'Join Party',
  joinPartyDesc: "Enter your friend's party code to join their lobby and race together.",
  enterCodePlaceholder: 'ENTER CODE',
  joinRoom: 'Join Room',
  sharePartyCode: 'Share Party Code',
  copyCode: 'Copy Code',
  copied: 'Copied',
  routeAndConditions: 'Flight Route & Conditions',
  connectedPilots: 'Connected Pilots',
  youWord: 'You',
  leaveParty: 'Leave Party',
  launchPartyRace: 'Launch Party Race',
  waitingForHost: 'Waiting for host to launch race...',

  crashWaterTitle: 'Crashed in water',
  crashWaterSub: 'Pull up before skimming the waves',
  crashWaterWarn: 'Pull up — Water',
  crashLavaTitle: 'Burned in molten lava',
  crashLavaSub: 'Pull up clear of the scorching magma waves',
  crashLavaWarn: 'Pull up — Molten Lava!',
  crashAcidTitle: 'Dissolved in toxic acid',
  crashAcidSub: 'Pull up above the boiling chemical waves',
  crashAcidWarn: 'Pull up — Toxic Acid!',
  crashIceTitle: 'Frozen in arctic abyss',
  crashIceSub: 'Pull up clear of the sub-zero ice waves',
  crashIceWarn: 'Pull up — Freezing Sea!',
  crashCyberTitle: 'Shorted in cyber surge',
  crashCyberSub: 'Pull up above the high-voltage grid sea',
  crashCyberWarn: 'Pull up — Cyber Surge!',
  crashMountainTitle: 'Crashed into mountain',
  crashMountainSub: 'Climb clear of the canyon ridges',
  crashMountainWarn: 'Pull up — Terrain!',
};

const AR: Translations = {
  wins: 'انتصارات',
  finishes: 'سباقات',
  deaths: 'تحطم',
  today: 'اليوم',
  worldMod: 'العالم',
  multiplayer: 'جماعي',
  party: 'غرفة',
  shop: 'المتجر',
  settings: 'الإعدادات',
  fly: 'انطلق',
  lobby: 'اللوبي',
  nameTagPlaceholder: 'اسم الطيار',
  close: 'إغلاق',
  done: 'تم',
  reset: 'إعادة ضبط',
  restart: 'إعادة السباق',
  resume: 'متابعة',
  paused: 'إيقاف مؤقت',
  mainMenu: 'القائمة الرئيسية',
  respawnR: 'عودة للطيران (R)',
  leftFlightZone: 'خرجت من منطقة الطيران',
  returningToMenu: 'جاري العودة للقائمة الرئيسية',

  lap: 'اللفة',
  gate: 'البوابة',
  best: 'الأفضل',
  afterburner: 'تيربو نشط',
  cooldown: 'تبريد',
  boostReady: 'التيربو جاهز',
  boost: 'تيربو',
  on: 'نشط',
  wait: 'انتظر',
  leavingAirspace: 'تخرج عن المجال الجوي — عد للداخل',
  wrongWay: 'اتجاه خاطئ',
  flyBanner: 'انطلق!',
  slideHint: 'حرّك إصبعك في أي مكان لتوجيه الطائرة',
  camChase: 'تتبع',
  camClose: 'قريب',
  camOverhead: 'علوي',

  victory1st: 'فوز بالمركز الأول!',
  placeFinish: 'نهاية السباق',
  totalTime: 'الوقت الإجمالي',
  newBest: 'رقم قياسي جديد',
  flyingStatus: 'يطير',
  partyLobby: 'لوبي الغرفة',
  racePartyAgain: 'إعادة سباق الغرفة',
  raceAgain: 'سباق جديد',

  tabGraphics: 'الجرافيكس',
  tabControls: 'التحكم',
  tabWorlds: 'العوالم',
  tabAudio: 'الصوت',
  languageLabel: 'لغة اللعبة',
  polyTierLabel: 'مستوى الجرافيكس والأداء',
  renderResLabel: 'دقة العرض',
  shadowsLabel: 'الظلال الديناميكية',
  surfaceShadersLabel: 'جودة السطح والمياه',
  sceneryDensityLabel: 'كثافة الأشجار والصخور',
  cloudsLabel: 'السحب ثلاثية الأبعاد',
  colorGradingLabel: 'تدرج الألوان',
  weatherLabel: 'حالة الطقس',
  weatherClear: 'سماء صافية',
  weatherMist: 'ضباب خفيف',
  weatherRain: 'أمطار عاصفة',
  bloomLabel: 'توهج الإضاءة',
  bloomDesc: 'توهج الشمس ومحركات الاحتراق',
  motionBlurLabel: 'ضبابية الحركة',
  motionBlurDesc: 'تأثير السرعة العالية حول الشاشة',
  dynamicFovLabel: 'توسيع الكاميرا بالتيربو',
  dynamicFovDesc: 'زاوية رؤية أوسع عند تشغيل التيربو',
  fpsCounterLabel: 'عدّاد الفريمات FPS',
  fpsCounterDesc: 'عرض معدل الإطارات مباشرة',
  pilotNameLabel: 'اسم الطيار',
  controlModeLabel: 'وضع التحكم باللمس',
  modeSlide: 'سلايد',
  modeJoystick: 'أنالوج',
  modeKeysOnly: 'أزرار فقط',
  cameraViewLabel: 'زاوية الكاميرا',
  sensitivityLabel: 'حساسية التوجيه',
  autopilotLabel: 'السواق الآلي (Autopilot)',
  autopilotDesc: 'يكمل الطيران للنهاية لو تركت التحكم، مع بقاء التحطم',
  assistLabel: 'مساعد الطيران السلس',
  assistDesc: 'توجيه لطيف نحو الحلقات عند ترك التحكم',
  invertPitchLabel: 'عكس الصعود والهبوط',
  invertPitchDesc: 'اسحب للأسفل للصعود مثل الطائرات الحقيقية',
  hudLayoutLabel: 'حجم الواجهة',
  hudFull: 'كامل',
  hudCompact: 'مضغوط',
  hudMin: 'بسيط',
  speedUnitLabel: 'وحدة السرعة',
  minimapLabel: 'الخريطة المصغرة',
  minimapDesc: 'عرض المسار والطائرات وحدود المنطقة',
  controlsHintLabel: 'تلميحات التحكم',
  controlsHintDesc: 'إظهار تلميح سريع أثناء الطيران',
  lockHudLabel: 'إخفاء أزرار الشاشة',
  lockHudDesc: 'إخفاء الأيقونات أثناء الطيران (زر H)',
  worldsHeader: 'العوالم والبيئات',
  worldsCountSuffix: 'عالم',
  searchWorldsPlaceholder: 'ابحث في 50 عالم...',
  allFilter: 'الكل',
  mapsHeader: 'خرائط السباق',
  mapsCountSuffix: 'خريطة',
  raceLapsLabel: 'عدد اللفات',
  aiOpponentsLabel: 'الطائرات المنافسة',
  solo: 'فردي',
  aiDifficultyLabel: 'صعوبة المنافسين',
  diffEasy: 'سهل',
  diffMedium: 'متوسط',
  diffHard: 'صعب',
  soundFxLabel: 'المؤثرات الصوتية',
  soundFxDesc: 'صوت المحرك والحلقات والعملات والتيربو',
  masterVolumeLabel: 'مستوى الصوت',
  showMore: 'عرض المزيد',

  hangarTitle: 'الحظيرة والمتجر',
  jetsUnlocked: 'طائرة مفتوحة',
  tabCoins: 'العملات',
  tabAds: 'الإعلانات',
  tabMissions: 'المهمات',
  tabDaily: 'اليومي',
  searchJetsPlaceholder: 'ابحث F-1 إلى F-500 أو الفئة...',
  filterAll: 'الكل',
  filterFree: 'مجاني',
  filterOwned: 'مملوك',
  filterLocked: 'مغلق',
  filterReady: 'جاهز',
  filterDone: 'مكتمل',
  equipped: 'مجهّزة',
  equip: 'تجهيز',
  coinsWord: 'عملة',
  noJetsMatch: 'لا توجد طائرات تطابق البحث.',
  freeBonusCoins: 'عملات مجانية فورية',
  freeBonusCoinsDesc: 'شاهد إعلان مكافأة قصير للحصول على +120 عملة',
  watchAd120: 'شاهد إعلان (+120)',
  loading: 'جاري التحميل...',
  watch: 'شاهد',
  claim: 'استلام',
  inProgress: 'قيد التقدم',
  dailyRewardsTitle: 'مكافآت الدخول اليومية (7 أيام)',
  dailyReady: 'مكافأة اليوم جاهزة للاستلام',
  dailyTomorrow: 'عد غداً للحصول على المكافأة التالية',
  claimDay: 'استلام اليوم',
  dayWord: 'اليوم',
  locked: 'مغلق',
  sponsorClip: 'مقطع مكافأة الراعي',
  cancel: 'إلغاء',

  partyTitle: 'اللعب الجماعي',
  partySubtitle: 'أنشئ كود غرفة أو أدخل كود صديقك للطيران معاً',
  yourNameTag: 'اسمك في السباق',
  createParty: 'إنشاء غرفة',
  createPartyDesc: 'ابدأ غرفة خاصة وشارك الكود المكوّن من 6 أحرف مع أصدقائك.',
  joinParty: 'انضمام لغرفة',
  joinPartyDesc: 'أدخل كود غرفة صديقك للانضمام والسباق معاً.',
  enterCodePlaceholder: 'أدخل الكود',
  joinRoom: 'دخول الغرفة',
  sharePartyCode: 'كود الغرفة للمشاركة',
  copyCode: 'نسخ الكود',
  copied: 'تم النسخ',
  routeAndConditions: 'المسار والعالم واللفات',
  connectedPilots: 'الطيارون المتصلون',
  youWord: 'أنت',
  leaveParty: 'مغادرة الغرفة',
  launchPartyRace: 'بدء السباق الجماعي',
  waitingForHost: 'بانتظار صاحب الغرفة لبدء السباق...',

  crashWaterTitle: 'سقطت في الماء',
  crashWaterSub: 'ارفع مقدمة الطائرة قبل ملامسة الأمواج',
  crashWaterWarn: 'ارفع الطائرة — مياه!',
  crashLavaTitle: 'احترقت في الحمم البركانية',
  crashLavaSub: 'حلّق عالياً فوق أمواج اللافا المشتعلة',
  crashLavaWarn: 'ارفع الطائرة — حمم بركانية!',
  crashAcidTitle: 'تحللت في الأحماض السامة',
  crashAcidSub: 'ابتعد عن بحيرة المواد الكيميائية المغلية',
  crashAcidWarn: 'ارفع الطائرة — أحماض كيميائية!',
  crashIceTitle: 'تجمّدت في الجليد القطبي',
  crashIceSub: 'ارفع الطائرة فوق المياه المتجمدة',
  crashIceWarn: 'ارفع الطائرة — بحر متجمد!',
  crashCyberTitle: 'تعطلت في شبكة الليزر',
  crashCyberSub: 'حلّق فوق أمواج الطاقة الكهربائية',
  crashCyberWarn: 'ارفع الطائرة — شبكة سايبر!',
  crashMountainTitle: 'اصطدمت بالجبل',
  crashMountainSub: 'تجنب قمم الجبال والصخور المرتفعة',
  crashMountainWarn: 'ارفع الطائرة — جبل!',
};

const FR: Partial<Translations> = {
  wins: 'Victoires',
  finishes: 'Arrivées',
  deaths: 'Crashs',
  today: "Aujourd'hui",
  worldMod: 'Monde',
  multiplayer: 'Multijoueur',
  party: 'Groupe',
  shop: 'Boutique',
  settings: 'Paramètres',
  fly: 'Voler',
  lobby: 'Salon',
  done: 'Terminé',
  reset: 'Réinitialiser',
  restart: 'Recommencer',
  resume: 'Reprendre',
  paused: 'Pause',
  mainMenu: 'Menu principal',
  respawnR: 'Réapparaître (R)',
  lap: 'Tour',
  gate: 'Porte',
  best: 'Record',
  boostReady: 'Turbo prêt',
  afterburner: 'Postcombustion',
  languageLabel: 'Langue',
  tabGraphics: 'Graphismes',
  tabControls: 'Contrôles',
  tabWorlds: 'Mondes',
  tabAudio: 'Audio',
  autopilotLabel: 'Pilote automatique',
  hangarTitle: 'Hangar & Boutique',
  tabCoins: 'Pièces',
  tabAds: 'Pubs',
  tabMissions: 'Missions',
  tabDaily: 'Quotidien',
  equipped: 'Équipé',
  equip: 'Équiper',
  claim: 'Réclamer',
  showMore: 'Afficher plus',
  raceAgain: 'Rejouer',
};

const ES: Partial<Translations> = {
  wins: 'Victorias',
  finishes: 'Finales',
  deaths: 'Choques',
  today: 'Hoy',
  worldMod: 'Mundo',
  multiplayer: 'Multijugador',
  party: 'Sala',
  shop: 'Tienda',
  settings: 'Ajustes',
  fly: 'Volar',
  lobby: 'Sala',
  done: 'Listo',
  reset: 'Restablecer',
  restart: 'Reiniciar',
  resume: 'Reanudar',
  paused: 'Pausa',
  mainMenu: 'Menú principal',
  respawnR: 'Reaparecer (R)',
  lap: 'Vuelta',
  gate: 'Puerta',
  best: 'Mejor',
  boostReady: 'Turbo listo',
  afterburner: 'Postcombustión',
  languageLabel: 'Idioma',
  tabGraphics: 'Gráficos',
  tabControls: 'Controles',
  tabWorlds: 'Mundos',
  tabAudio: 'Audio',
  autopilotLabel: 'Piloto automático',
  hangarTitle: 'Hangar y Tienda',
  tabCoins: 'Monedas',
  tabAds: 'Anuncios',
  tabMissions: 'Misiones',
  tabDaily: 'Diario',
  equipped: 'Equipado',
  equip: 'Equipar',
  claim: 'Reclamar',
  showMore: 'Mostrar más',
  raceAgain: 'Correr de nuevo',
};

const DE: Partial<Translations> = {
  wins: 'Siege',
  finishes: 'Zieleinläufe',
  deaths: 'Abstürze',
  today: 'Heute',
  worldMod: 'Welt',
  multiplayer: 'Mehrspieler',
  party: 'Gruppe',
  shop: 'Shop',
  settings: 'Einstellungen',
  fly: 'Fliegen',
  lobby: 'Lobby',
  done: 'Fertig',
  reset: 'Zurücksetzen',
  restart: 'Neustart',
  resume: 'Fortsetzen',
  paused: 'Pausiert',
  mainMenu: 'Hauptmenü',
  respawnR: 'Wiederbeleben (R)',
  lap: 'Runde',
  gate: 'Tor',
  best: 'Beste',
  boostReady: 'Boost bereit',
  afterburner: 'Nachbrenner',
  languageLabel: 'Sprache',
  tabGraphics: 'Grafik',
  tabControls: 'Steuerung',
  tabWorlds: 'Welten',
  tabAudio: 'Audio',
  autopilotLabel: 'Autopilot',
  hangarTitle: 'Hangar & Shop',
  tabCoins: 'Münzen',
  tabAds: 'Werbung',
  tabMissions: 'Missionen',
  tabDaily: 'Täglich',
  equipped: 'Ausgerüstet',
  equip: 'Ausrüsten',
  claim: 'Abholen',
  showMore: 'Mehr anzeigen',
  raceAgain: 'Nochmal fliegen',
};

const TR: Partial<Translations> = {
  wins: 'Galibiyet',
  finishes: 'Bitiş',
  deaths: 'Kaza',
  today: 'Bugün',
  worldMod: 'Dünya',
  multiplayer: 'Çok Oyunculu',
  party: 'Oda',
  shop: 'Mağaza',
  settings: 'Ayarlar',
  fly: 'Uç',
  lobby: 'Lobi',
  done: 'Tamam',
  reset: 'Sıfırla',
  restart: 'Yeniden Başlat',
  resume: 'Devam Et',
  paused: 'Duraklatıldı',
  mainMenu: 'Ana Menü',
  respawnR: 'Yeniden Doğ (R)',
  lap: 'Tur',
  gate: 'Kapı',
  best: 'En İyi',
  boostReady: 'Turbo Hazır',
  afterburner: 'Art Yakıcı',
  languageLabel: 'Dil',
  tabGraphics: 'Grafik',
  tabControls: 'Kontroller',
  tabWorlds: 'Dünyalar',
  tabAudio: 'Ses',
  autopilotLabel: 'Otopilot',
  hangarTitle: 'Hangar ve Mağaza',
  tabCoins: 'Altın',
  tabAds: 'Reklam',
  tabMissions: 'Görevler',
  tabDaily: 'Günlük',
  equipped: 'Seçili',
  equip: 'Seç',
  claim: 'Al',
  showMore: 'Daha Fazla',
  raceAgain: 'Tekrar Yarış',
};

const PT: Partial<Translations> = {
  wins: 'Vitórias',
  finishes: 'Chegadas',
  deaths: 'Quedas',
  today: 'Hoje',
  worldMod: 'Mundo',
  multiplayer: 'Multijogador',
  party: 'Sala',
  shop: 'Loja',
  settings: 'Configurações',
  fly: 'Voar',
  lobby: 'Lobby',
  done: 'Concluído',
  reset: 'Redefinir',
  restart: 'Reiniciar',
  resume: 'Continuar',
  paused: 'Pausado',
  mainMenu: 'Menu Principal',
  respawnR: 'Renovar Voo (R)',
  lap: 'Volta',
  gate: 'Portal',
  best: 'Melhor',
  boostReady: 'Turbo Pronto',
  afterburner: 'Pós-combustão',
  languageLabel: 'Idioma',
  tabGraphics: 'Gráficos',
  tabControls: 'Controles',
  tabWorlds: 'Mundos',
  tabAudio: 'Áudio',
  autopilotLabel: 'Piloto Automático',
  hangarTitle: 'Hangar e Loja',
  tabCoins: 'Moedas',
  tabAds: 'Anúncios',
  tabMissions: 'Missões',
  tabDaily: 'Diário',
  equipped: 'Equipado',
  equip: 'Equipar',
  claim: 'Resgatar',
  showMore: 'Mostrar mais',
  raceAgain: 'Correr novamente',
};

const RU: Partial<Translations> = {
  wins: 'Победы',
  finishes: 'Финиши',
  deaths: 'Аварии',
  today: 'Сегодня',
  worldMod: 'Мир',
  multiplayer: 'Мультиплеер',
  party: 'Комната',
  shop: 'Магазин',
  settings: 'Настройки',
  fly: 'Полёт',
  lobby: 'Лобби',
  done: 'Готово',
  reset: 'Сброс',
  restart: 'Заново',
  resume: 'Продолжить',
  paused: 'Пауза',
  mainMenu: 'Главное меню',
  respawnR: 'Возрождение (R)',
  lap: 'Круг',
  gate: 'Врата',
  best: 'Рекорд',
  boostReady: 'Ускорение готово',
  afterburner: 'Форсаж',
  languageLabel: 'Язык',
  tabGraphics: 'Графика',
  tabControls: 'Управление',
  tabWorlds: 'Миры',
  tabAudio: 'Звук',
  autopilotLabel: 'Автопилот',
  hangarTitle: 'Ангар и Магазин',
  tabCoins: 'Монеты',
  tabAds: 'Реклама',
  tabMissions: 'Миссии',
  tabDaily: 'Ежедневно',
  equipped: 'Выбрано',
  equip: 'Выбрать',
  claim: 'Забрать',
  showMore: 'Показать ещё',
  raceAgain: 'Ещё раз',
};

const DICTIONARIES: Record<LanguageId, Translations> = {
  en: EN,
  ar: AR,
  fr: { ...EN, ...FR },
  es: { ...EN, ...ES },
  de: { ...EN, ...DE },
  tr: { ...EN, ...TR },
  pt: { ...EN, ...PT },
  ru: { ...EN, ...RU },
};

export function getTranslations(lang: LanguageId): Translations {
  return DICTIONARIES[lang] ?? EN;
}

export function formatMissionText(
  lang: LanguageId,
  metric:
    | 'ringsPassed'
    | 'finishes'
    | 'wins'
    | 'racesPlayedToday'
    | 'totalCoinsEarned'
    | 'maxSpeedKmh'
    | 'zeroCrashWins'
    | 'totalAdsWatched',
  target: number,
  fallbackTitle: string,
  fallbackDesc: string,
  index: number
): { title: string; description: string } {
  if (lang === 'en') {
    return { title: fallbackTitle, description: fallbackDesc };
  }
  const num = target.toLocaleString();
  if (lang === 'ar') {
    switch (metric) {
      case 'ringsPassed':
        return { title: `عدّاء الحلقات #${index + 1}`, description: `حلّق عبر ${num} حلقة` };
      case 'finishes':
        return { title: `مكمل السباقات #${index + 1}`, description: `أكمل ${num} سباق بنجاح` };
      case 'wins':
        return { title: `بطل الصدارة #${index + 1}`, description: `احصل على المركز الأول ${num} مرة` };
      case 'racesPlayedToday':
        return { title: `طيار اليوم #${index + 1}`, description: `العب ${num} سباقات اليوم` };
      case 'totalCoinsEarned':
        return { title: `جامع العملات #${index + 1}`, description: `اجمع ${num} عملة إجمالاً` };
      case 'maxSpeedKmh':
        return { title: `كاسر السرعة #${index + 1}`, description: `بلوغ سرعة ${num} كم/س` };
      case 'zeroCrashWins':
        return { title: `الطيار المثالي #${index + 1}`, description: `فُز بـ ${num} سباق بدون تحطم` };
      case 'totalAdsWatched':
        return { title: `داعم الحظيرة #${index + 1}`, description: `شاهد ${num} إعلان مكافأة` };
    }
  }
  // Clean universal fallback for other languages
  return { title: fallbackTitle, description: fallbackDesc };
}
