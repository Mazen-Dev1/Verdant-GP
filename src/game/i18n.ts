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
  fullscreen: string;
  exitFullscreen: string;
  fullscreenDesc: string;
  autoFullscreenLabel: string;
  autoFullscreenDesc: string;
  orientationLabel: string;
  orientationDesc: string;
  orientAuto: string;
  orientLandscape: string;
  orientPortrait: string;
  leaderboard: string;
  leaderboardTitle: string;
  leaderboardSubtitle: string;
  lbWins: string;
  lbCoins: string;
  lbPlaytime: string;
  lbStreak: string;
  lbJets: string;
  lbAds: string;
  lbMissions: string;
  lbRank: string;
  lbPilot: string;
  lbEmpty: string;
  lbGoogleNote: string;
  lbRefresh: string;
  lbSubmit: string;
  lbSynced: string;
  lbOffline: string;
  lbCloudLive: string;
  lbSignInPrompt: string;
  account: string;
  authTitle: string;
  authSubtitle: string;
  authGoogle: string;
  authOr: string;
  authTabSignIn: string;
  authTabSignUp: string;
  authIdentifierLabel: string;
  authIdentifierPlaceholder: string;
  authUsernameLabel: string;
  authUsernamePlaceholder: string;
  authEmailOptionalLabel: string;
  authEmailPlaceholder: string;
  authPasswordLabel: string;
  authPasswordPlaceholder: string;
  authSignInBtn: string;
  authCreateBtn: string;
  authGuestBtn: string;
  authSignOut: string;
  authSyncNow: string;
  authSyncing: string;
  authSynced: string;
  authSyncError: string;
  authProviderGoogle: string;
  authProviderEmail: string;
  authProviderUsername: string;
  authProviderGuest: string;
  authGuestHint: string;
  authUsernameNote: string;
  authConsoleTip: string;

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
  fullscreen: 'Fullscreen',
  exitFullscreen: 'Exit Fullscreen',
  fullscreenDesc: 'Expand the game to fill the entire screen (F)',
  autoFullscreenLabel: 'Auto-Fullscreen on Fly',
  autoFullscreenDesc: 'Automatically enter fullscreen when starting a race',
  orientationLabel: 'Screen Orientation',
  orientationDesc: 'Rotate freely or lock landscape/portrait layout for mobile play',
  orientAuto: 'Auto',
  orientLandscape: 'Landscape',
  orientPortrait: 'Portrait',
  leaderboard: 'Leaderboard',
  leaderboardTitle: 'Global Leaderboard',
  leaderboardSubtitle: 'Real player rankings synced across pilots',
  lbWins: 'Wins',
  lbCoins: 'Coins',
  lbPlaytime: 'Playtime',
  lbStreak: 'Daily Streak',
  lbJets: 'Jets Owned',
  lbAds: 'Ads Watched',
  lbMissions: 'Missions',
  lbRank: 'Rank',
  lbPilot: 'Pilot',
  lbEmpty: 'No pilots ranked yet. Fly a race to appear on the board!',
  lbGoogleNote: 'Sign in with Google, Username/Email + Password, or Guest to sync your stats and compete globally across all 7 categories.',
  lbRefresh: 'Refresh',
  lbSubmit: 'Sync Score',
  lbSynced: 'Synced',
  lbOffline: 'Offline mode (saved locally)',
  lbCloudLive: 'Live cloud rankings powered by Firestore.',
  lbSignInPrompt: 'Sign in to publish your score & save progress to the cloud.',
  account: 'Account',
  authTitle: 'Pilot Account',
  authSubtitle: 'Sign in to sync your 500 jets, coins, missions, and global rank',
  authGoogle: 'Continue with Google',
  authOr: 'OR',
  authTabSignIn: 'Sign In',
  authTabSignUp: 'Create Account',
  authIdentifierLabel: 'Username or Email',
  authIdentifierPlaceholder: 'e.g. ace_pilot or you@email.com',
  authUsernameLabel: 'Username',
  authUsernamePlaceholder: 'e.g. falcon_01',
  authEmailOptionalLabel: 'Email (Optional)',
  authEmailPlaceholder: 'you@email.com',
  authPasswordLabel: 'Password',
  authPasswordPlaceholder: 'Minimum 6 characters',
  authSignInBtn: 'Sign In',
  authCreateBtn: 'Create Account',
  authGuestBtn: 'Continue as Guest',
  authSignOut: 'Sign Out',
  authSyncNow: 'Sync Cloud Save',
  authSyncing: 'Syncing...',
  authSynced: 'Cloud Synced',
  authSyncError: 'Sync pending',
  authProviderGoogle: 'Google Account',
  authProviderEmail: 'Email Account',
  authProviderUsername: 'Username Account',
  authProviderGuest: 'Guest Pilot',
  authGuestHint: 'Guest progress is saved online for this session. Switch to Google or create an account to keep it forever.',
  authUsernameNote: 'Leave email blank to sign in using Username + Password only.',
  authConsoleTip: 'Google Sign-In works immediately. To also enable Email/Username & Guest login, toggle them ON in Firebase Console → Authentication → Sign-in method.',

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
  fullscreen: 'ملء الشاشة',
  exitFullscreen: 'إنهاء ملء الشاشة',
  fullscreenDesc: 'توسيع اللعبة لتملأ الشاشة بالكامل (F)',
  autoFullscreenLabel: 'ملء الشاشة تلقائياً عند الانطلاق',
  autoFullscreenDesc: 'الدخول لوضع ملء الشاشة تلقائياً عند بدء السباق',
  orientationLabel: 'وضع واتجاه الشاشة',
  orientationDesc: 'تبديل تلقائي عند قلب الهاتف أو تثبيت الوضع العرضي/الطولي لإظهار كل الأزرار',
  orientAuto: 'تلقائي',
  orientLandscape: 'عرضي',
  orientPortrait: 'طولي',
  leaderboard: 'المتصدرين',
  leaderboardTitle: 'لوحة المتصدرين',
  leaderboardSubtitle: 'ترتيب اللاعبين الحقيقي في 7 فئات',
  lbWins: 'الانتصارات',
  lbCoins: 'الأموال',
  lbPlaytime: 'وقت اللعب',
  lbStreak: 'الدخول اليومي',
  lbJets: 'الطائرات',
  lbAds: 'الإعلانات',
  lbMissions: 'المهمات',
  lbRank: 'المركز',
  lbPilot: 'الطيار',
  lbEmpty: 'لا يوجد متصدرون بعد. أكمل سباقاً أو حدّث نقاطك لتظهر في القائمة!',
  lbGoogleNote: 'سجّل الدخول بحساب Google أو اسم المستخدم/البريد وكلمة المرور أو كضيف لمزامنة تقدمك والمنافسة في جميع الفئات الـ 7.',
  lbRefresh: 'تحديث',
  lbSubmit: 'مزامنة',
  lbSynced: 'تمت المزامنة',
  lbOffline: 'وضع غير متصل (محفوظ محلياً)',
  lbCloudLive: 'الترتيب العالمي المباشر متصل بالسحابة.',
  lbSignInPrompt: 'سجّل الدخول لنشر نتيجتك وحفظ تقدمك سحابياً.',
  account: 'الحساب',
  authTitle: 'حساب الطيار',
  authSubtitle: 'سجّل الدخول لحفظ طائراتك وعملاتك ومهماتك وترتيبك العالمي',
  authGoogle: 'المتابعة باستخدام Google',
  authOr: 'أو',
  authTabSignIn: 'تسجيل الدخول',
  authTabSignUp: 'إنشاء حساب',
  authIdentifierLabel: 'اسم المستخدم أو البريد الإلكتروني',
  authIdentifierPlaceholder: 'مثال: ace_pilot أو you@email.com',
  authUsernameLabel: 'اسم المستخدم',
  authUsernamePlaceholder: 'مثال: falcon_01',
  authEmailOptionalLabel: 'البريد الإلكتروني (اختياري)',
  authEmailPlaceholder: 'you@email.com',
  authPasswordLabel: 'كلمة المرور',
  authPasswordPlaceholder: '6 أحرف على الأقل',
  authSignInBtn: 'دخول',
  authCreateBtn: 'إنشاء الحساب',
  authGuestBtn: 'الدخول كضيف',
  authSignOut: 'تسجيل الخروج',
  authSyncNow: 'مزامنة الحفظ السحابي',
  authSyncing: 'جاري المزامنة...',
  authSynced: 'متزامن سحابياً',
  authSyncError: 'بانتظار المزامنة',
  authProviderGoogle: 'حساب Google',
  authProviderEmail: 'بريد إلكتروني',
  authProviderUsername: 'اسم مستخدم',
  authProviderGuest: 'طيار ضيف',
  authGuestHint: 'حساب الضيف يحفظ تقدمك حالياً. سجّل بـ Google أو أنشئ حساباً لحفظه بشكل دائم على أي جهاز.',
  authUsernameNote: 'اترك البريد فارغاً إذا كنت تريد التسجيل باسم المستخدم وكلمة المرور فقط.',
  authConsoleTip: 'تسجيل الدخول بـ Google جاهز فوراً. لتفعيل الدخول باسم المستخدم/البريد والضيف أيضاً، فعّلهما من Firebase Console ← Authentication ← Sign-in method.',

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
  fullscreen: 'Plein écran',
  exitFullscreen: 'Quitter le plein écran',
  fullscreenDesc: 'Étendre le jeu sur tout l’écran (F)',
  autoFullscreenLabel: 'Plein écran auto en vol',
  autoFullscreenDesc: 'Passer en plein écran au départ de la course',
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
  fullscreen: 'Pantalla completa',
  exitFullscreen: 'Salir de pantalla completa',
  fullscreenDesc: 'Expandir el juego a toda la pantalla (F)',
  autoFullscreenLabel: 'Pantalla completa automática',
  autoFullscreenDesc: 'Activar pantalla completa al empezar la carrera',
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
  fullscreen: 'Vollbild',
  exitFullscreen: 'Vollbild beenden',
  fullscreenDesc: 'Spiel über den gesamten Bildschirm erweitern (F)',
  autoFullscreenLabel: 'Auto-Vollbild beim Start',
  autoFullscreenDesc: 'Beim Rennstart automatisch Vollbild aktivieren',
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
  fullscreen: 'Tam Ekran',
  exitFullscreen: 'Tam Ekrandan Çık',
  fullscreenDesc: 'Oyunu tüm ekrana yay (F)',
  autoFullscreenLabel: 'Uçuşta Otomatik Tam Ekran',
  autoFullscreenDesc: 'Yarış başlayınca otomatik tam ekrana geç',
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
  fullscreen: 'Tela cheia',
  exitFullscreen: 'Sair da tela cheia',
  fullscreenDesc: 'Expandir o jogo para toda a tela (F)',
  autoFullscreenLabel: 'Tela cheia automática',
  autoFullscreenDesc: 'Entrar em tela cheia ao iniciar a corrida',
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
  fullscreen: 'Полный экран',
  exitFullscreen: 'Выйти из полного экрана',
  fullscreenDesc: 'Развернуть игру на весь экран (F)',
  autoFullscreenLabel: 'Авто полн. экран при старте',
  autoFullscreenDesc: 'Автоматически включать полный экран при старте',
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
