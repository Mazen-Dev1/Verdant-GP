import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  PlayerProgress,
  createDefaultProgress,
  getJetSpec,
  getTodayKey,
  normalizeTodayStats,
} from '../game/progression';
import { LanguageId } from '../game/i18n';

export type AuthProviderKind = 'google' | 'password' | 'username' | 'anonymous';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  username: string;
  email: string;
  provider: AuthProviderKind;
  photoUrl: string;
}

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'error';

export interface SignUpPayload {
  username: string;
  email?: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  authReady: boolean;
  syncState: CloudSyncState;
  lastError: string | null;
  clearError: () => void;
  signInWithGoogle: (lang?: LanguageId) => Promise<UserProfileRecord | null>;
  signInWithIdentifier: (identifier: string, password: string, lang?: LanguageId) => Promise<UserProfileRecord | null>;
  signUpWithAccount: (payload: SignUpPayload, lang?: LanguageId) => Promise<UserProfileRecord | null>;
  signInAsGuest: (lang?: LanguageId) => Promise<UserProfileRecord | null>;
  signOutUser: () => Promise<void>;
  updatePilotDisplayName: (displayName: string) => Promise<void>;
  loadCloudProgress: () => Promise<PlayerProgress | null>;
  scheduleCloudProgressSave: (progress: PlayerProgress) => void;
  saveCloudProgressNow: (progress: PlayerProgress) => Promise<boolean>;
  syncCloudLeaderboard: (playerName: string, progress: PlayerProgress) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const SYNTHETIC_DOMAIN = 'verdantgp.local';

function sanitizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 20);
}

function identifierToEmail(rawIdentifier: string): { email: string; isUsername: boolean; cleanUsername: string } {
  const trimmed = rawIdentifier.trim();
  if (trimmed.includes('@')) {
    return {
      email: trimmed.toLowerCase(),
      isUsername: false,
      cleanUsername: sanitizeUsername(trimmed.split('@')[0] || ''),
    };
  }
  const cleanUsername = sanitizeUsername(trimmed);
  return {
    email: `${cleanUsername}@${SYNTHETIC_DOMAIN}`,
    isUsername: true,
    cleanUsername,
  };
}

function clampNum(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, n));
}

function clampInt(val: unknown, min: number, max: number, fallback = 0): number {
  return Math.floor(clampNum(val, min, max, fallback));
}

function sanitizeDisplayName(raw: string | null | undefined, fallback = 'ACE-01'): string {
  const cleaned = (raw || '').trim().slice(0, 20);
  return cleaned.length >= 1 ? cleaned : fallback;
}

function sanitizeAdProgress(raw: Record<string, number> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  const entries = Object.entries(raw).slice(0, 200);
  for (const [k, v] of entries) {
    if (k.length >= 1 && k.length <= 24) {
      out[k] = clampInt(v, 0, 1000, 0);
    }
  }
  return out;
}

function serializeProgressDoc(uid: string, progress: PlayerProgress) {
  const normalized = normalizeTodayStats(progress);
  const s = normalized.stats;
  return {
    uid,
    coins: clampInt(normalized.coins, 0, 50000000, 0),
    selectedJetId: getJetSpec(normalized.selectedJetId).id.slice(0, 12),
    unlockedJetIds: Array.from(new Set(normalized.unlockedJetIds)).slice(0, 500),
    claimedMissions: Array.from(new Set(normalized.claimedMissions)).slice(0, 200),
    adProgress: sanitizeAdProgress(normalized.adProgress),
    dailyStreakDay: clampInt(normalized.dailyStreakDay, 0, 7, 0),
    lastDailyClaimDate: normalized.lastDailyClaimDate ? String(normalized.lastDailyClaimDate).slice(0, 16) : null,
    stats: {
      wins: clampInt(s.wins, 0, 100000, 0),
      finishes: clampInt(s.finishes, 0, 100000, 0),
      deaths: clampInt(s.deaths, 0, 500000, 0),
      racesPlayedToday: clampInt(s.racesPlayedToday, 0, 5000, 0),
      todayKey: (s.todayKey || getTodayKey()).slice(0, 16),
      ringsPassed: clampInt(s.ringsPassed, 0, 10000000, 0),
      totalCoinsEarned: clampInt(s.totalCoinsEarned, 0, 100000000, 0),
      maxSpeedKmh: clampNum(s.maxSpeedKmh, 0, 2000, 0),
      zeroCrashWins: clampInt(s.zeroCrashWins, 0, 100000, 0),
      totalAdsWatched: clampInt(s.totalAdsWatched, 0, 100000, 0),
      playTimeSec: clampInt(s.playTimeSec, 0, 100000000, 0),
      bestDailyStreak: clampInt(s.bestDailyStreak, 0, 36500, 1),
    },
    updatedAt: serverTimestamp(),
  };
}

export function mergePlayerProgress(local: PlayerProgress, remote: PlayerProgress): PlayerProgress {
  const def = createDefaultProgress();
  const mergedAd: Record<string, number> = { ...local.adProgress };
  for (const [k, v] of Object.entries(remote.adProgress ?? {})) {
    mergedAd[k] = Math.max(mergedAd[k] ?? 0, clampInt(v, 0, 1000, 0));
  }

  const today = getTodayKey();
  const localTodayRaces = local.stats.todayKey === today ? local.stats.racesPlayedToday : 0;
  const remoteTodayRaces = remote.stats.todayKey === today ? remote.stats.racesPlayedToday : 0;

  const latestDailyClaim =
    !local.lastDailyClaimDate
      ? remote.lastDailyClaimDate
      : !remote.lastDailyClaimDate
      ? local.lastDailyClaimDate
      : local.lastDailyClaimDate >= remote.lastDailyClaimDate
      ? local.lastDailyClaimDate
      : remote.lastDailyClaimDate;

  const unlocked = Array.from(
    new Set([...def.unlockedJetIds, ...local.unlockedJetIds, ...remote.unlockedJetIds])
  ).slice(0, 500);

  const selectedJetId = unlocked.includes(remote.selectedJetId)
    ? remote.selectedJetId
    : unlocked.includes(local.selectedJetId)
    ? local.selectedJetId
    : 'f1';

  return normalizeTodayStats({
    coins: Math.max(local.coins, remote.coins),
    selectedJetId,
    unlockedJetIds: unlocked,
    adProgress: mergedAd,
    claimedMissions: Array.from(new Set([...local.claimedMissions, ...remote.claimedMissions])).slice(0, 200),
    dailyStreakDay: Math.max(local.dailyStreakDay, remote.dailyStreakDay),
    lastDailyClaimDate: latestDailyClaim,
    stats: {
      wins: Math.max(local.stats.wins, remote.stats.wins),
      finishes: Math.max(local.stats.finishes, remote.stats.finishes),
      deaths: Math.max(local.stats.deaths, remote.stats.deaths),
      racesPlayedToday: Math.max(localTodayRaces, remoteTodayRaces),
      todayKey: today,
      ringsPassed: Math.max(local.stats.ringsPassed, remote.stats.ringsPassed),
      totalCoinsEarned: Math.max(local.stats.totalCoinsEarned, remote.stats.totalCoinsEarned),
      maxSpeedKmh: Math.max(local.stats.maxSpeedKmh, remote.stats.maxSpeedKmh),
      zeroCrashWins: Math.max(local.stats.zeroCrashWins, remote.stats.zeroCrashWins),
      totalAdsWatched: Math.max(local.stats.totalAdsWatched, remote.stats.totalAdsWatched),
      playTimeSec: Math.max(local.stats.playTimeSec || 0, remote.stats.playTimeSec || 0),
      bestDailyStreak: Math.max(local.stats.bestDailyStreak || 1, remote.stats.bestDailyStreak || 1),
    },
  });
}

function mapFirebaseAuthError(error: unknown, lang: LanguageId = 'en'): string {
  const ar = lang === 'ar';
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return ar ? 'تم إغلاق نافذة تسجيل الدخول قبل الإكمال.' : 'Sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return ar ? 'المتصفح منع نافذة تسجيل الدخول. اسمح بالنوافذ المنبثقة ثم حاول مجدداً.' : 'Popup was blocked by the browser. Please allow popups and try again.';
    case 'auth/cancelled-popup-request':
      return ar ? 'تم إلغاء الطلب السابق. حاول مرة أخرى.' : 'Sign-in request was cancelled. Please try again.';
    case 'auth/operation-not-allowed':
      return ar
        ? 'هذا الخيار غير مفعّل بعد في Firebase Console (Authentication → Sign-in method). استخدم حساب Google الآن أو فعّل Email/Password و Anonymous.'
        : 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method). Use Google Sign-In now, or enable Email/Password & Anonymous.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return ar ? 'اسم المستخدم/البريد أو كلمة المرور غير صحيحة.' : 'Incorrect username/email or password.';
    case 'auth/email-already-in-use':
      return ar ? 'اسم المستخدم أو البريد مسجّل بالفعل. جرّب تسجيل الدخول.' : 'This username or email is already registered. Try signing in instead.';
    case 'auth/weak-password':
      return ar ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' : 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return ar ? 'صيغة البريد الإلكتروني أو اسم المستخدم غير صالحة.' : 'Invalid email or username format.';
    case 'auth/too-many-requests':
      return ar ? 'محاولات كثيرة متتالية. انتظر قليلاً ثم حاول مجدداً.' : 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return ar ? 'تحقق من اتصالك بالإنترنت ثم حاول مجدداً.' : 'Network error. Please check your internet connection.';
    case 'auth/unauthorized-domain':
      return ar ? 'هذا النطاق غير مضاف في Authorized domains داخل Firebase Console.' : 'This domain is not listed under Authorized domains in Firebase Console.';
    default: {
      const rawMsg = error instanceof Error ? error.message : '';
      if (rawMsg.startsWith('{') && rawMsg.includes('"operationType"')) {
        return ar
          ? 'تم تسجيل الدخول ولكن تعذّرت مزامنة الملف الشخصي حالياً. أعد المحاولة بعد لحظات.'
          : 'Signed in, but profile sync failed temporarily. Please try again in a moment.';
      }
      return rawMsg || (ar ? 'حدث خطأ أثناء تسجيل الدخول.' : 'Authentication failed.');
    }
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncState, setSyncState] = useState<CloudSyncState>('idle');
  const [lastError, setLastError] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const pendingProgressRef = useRef<PlayerProgress | null>(null);
  const profileSyncChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const explicitAuthInFlightRef = useRef<boolean>(false);

  const clearError = useCallback(() => setLastError(null), []);

  const ensureProfileDoc = useCallback(
    (fbUser: User, preferred?: Partial<UserProfileRecord>): Promise<UserProfileRecord> => {
      const task = profileSyncChainRef.current
        .catch(() => {
          // Keep queue alive after any prior failure
        })
        .then(async (): Promise<UserProfileRecord> => {
          const profilePath = `users/${fbUser.uid}/private/profile`;
          const ref = doc(db, 'users', fbUser.uid, 'private', 'profile');

          let exists = false;
          let existingData: Partial<UserProfileRecord> | null = null;
          try {
            const snap = await getDoc(ref);
            if (snap.exists()) {
              exists = true;
              const data = snap.data();
              existingData = {
                uid: String(data.uid || fbUser.uid),
                displayName: String(data.displayName || ''),
                username: String(data.username || ''),
                email: String(data.email || ''),
                provider: (data.provider as AuthProviderKind) || 'google',
                photoUrl: String(data.photoUrl || ''),
              };
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            if (!msg.toLowerCase().includes('offline')) {
              handleFirestoreError(err, OperationType.GET, profilePath);
            }
          }

          const rawEmail = preferred?.email ?? existingData?.email ?? fbUser.email ?? '';
          const isSynthetic = rawEmail.endsWith(`@${SYNTHETIC_DOMAIN}`);
          const derivedProvider: AuthProviderKind =
            preferred?.provider ??
            existingData?.provider ??
            (fbUser.isAnonymous
              ? 'anonymous'
              : fbUser.providerData.some((p) => p.providerId === 'google.com')
              ? 'google'
              : isSynthetic
              ? 'username'
              : 'password');

          const rawPhoto = String(preferred?.photoUrl ?? existingData?.photoUrl ?? fbUser.photoURL ?? '');
          const record: UserProfileRecord = {
            uid: fbUser.uid,
            displayName: sanitizeDisplayName(
              preferred?.displayName ?? existingData?.displayName ?? fbUser.displayName ?? (fbUser.isAnonymous ? 'Guest Pilot' : rawEmail.split('@')[0]),
              'ACE-01'
            ),
            username: sanitizeUsername(preferred?.username ?? existingData?.username ?? (isSynthetic ? rawEmail.split('@')[0] : '')),
            email: isSynthetic ? '' : String(rawEmail).slice(0, 120),
            provider: derivedProvider,
            photoUrl: rawPhoto.startsWith('https://') ? rawPhoto.slice(0, 500) : '',
          };

          const mutableFields = {
            displayName: record.displayName,
            username: record.username,
            email: record.email,
            provider: record.provider,
            photoUrl: record.photoUrl,
            updatedAt: serverTimestamp(),
          };

          try {
            if (exists) {
              // Update only mutable fields so immutable uid & createdAt are never altered.
              await updateDoc(ref, mutableFields);
            } else {
              try {
                await setDoc(ref, {
                  uid: record.uid,
                  ...mutableFields,
                  createdAt: serverTimestamp(),
                });
              } catch (createErr) {
                const code =
                  typeof createErr === 'object' && createErr !== null && 'code' in createErr
                    ? String((createErr as { code?: unknown }).code || '')
                    : '';
                // If another tab created the document concurrently, retry as a safe update.
                if (code === 'permission-denied') {
                  await updateDoc(ref, mutableFields);
                } else {
                  throw createErr;
                }
              }
            }
          } catch (err) {
            handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, profilePath);
          }

          setProfile(record);
          return record;
        });

      profileSyncChainRef.current = task;
      return task;
    },
    []
  );

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setProfile(null);
        setSyncState('idle');
        return;
      }
      const fallbackProfile: UserProfileRecord = {
        uid: fbUser.uid,
        displayName: sanitizeDisplayName(
          fbUser.displayName || (fbUser.isAnonymous ? 'Guest Pilot' : fbUser.email?.split('@')[0]),
          'ACE-01'
        ),
        username: fbUser.email?.endsWith(`@${SYNTHETIC_DOMAIN}`)
          ? sanitizeUsername(fbUser.email.split('@')[0])
          : '',
        email: fbUser.email?.endsWith(`@${SYNTHETIC_DOMAIN}`) ? '' : fbUser.email || '',
        provider: fbUser.isAnonymous
          ? 'anonymous'
          : fbUser.providerData.some((p) => p.providerId === 'google.com')
          ? 'google'
          : fbUser.email?.endsWith(`@${SYNTHETIC_DOMAIN}`)
          ? 'username'
          : 'password',
        photoUrl: fbUser.photoURL?.startsWith('https://') ? fbUser.photoURL : '',
      };
      setProfile(fallbackProfile);
      // Avoid racing an explicit sign-in handler that is already writing the profile doc.
      if (!explicitAuthInFlightRef.current) {
        void ensureProfileDoc(fbUser).catch(() => {
          // Keep fallback local profile if offline / transient read error
        });
      }
    });
    return () => {
      unsub();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [ensureProfileDoc]);

  const signInWithGoogle = useCallback(
    async (lang: LanguageId = 'en'): Promise<UserProfileRecord | null> => {
      setLastError(null);
      explicitAuthInFlightRef.current = true;
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        const rec = await ensureProfileDoc(cred.user, {
          provider: 'google',
          displayName: sanitizeDisplayName(cred.user.displayName, 'ACE-01'),
          email: cred.user.email || '',
          photoUrl: cred.user.photoURL || '',
        });
        return rec;
      } catch (err) {
        setLastError(mapFirebaseAuthError(err, lang));
        return null;
      } finally {
        explicitAuthInFlightRef.current = false;
      }
    },
    [ensureProfileDoc]
  );

  const signInWithIdentifier = useCallback(
    async (identifier: string, password: string, lang: LanguageId = 'en'): Promise<UserProfileRecord | null> => {
      setLastError(null);
      const ar = lang === 'ar';
      const { email, isUsername, cleanUsername } = identifierToEmail(identifier);
      if (!email || (isUsername && cleanUsername.length < 3)) {
        setLastError(ar ? 'أدخل اسم مستخدم (3 أحرف على الأقل) أو بريداً إلكترونياً صالحاً.' : 'Enter a valid username (min 3 chars) or email address.');
        return null;
      }
      if (password.length < 6) {
        setLastError(ar ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' : 'Password must be at least 6 characters.');
        return null;
      }
      explicitAuthInFlightRef.current = true;
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        return await ensureProfileDoc(cred.user, {
          provider: isUsername ? 'username' : 'password',
          username: isUsername ? cleanUsername : undefined,
        });
      } catch (err) {
        setLastError(mapFirebaseAuthError(err, lang));
        return null;
      } finally {
        explicitAuthInFlightRef.current = false;
      }
    },
    [ensureProfileDoc]
  );

  const signUpWithAccount = useCallback(
    async (payload: SignUpPayload, lang: LanguageId = 'en'): Promise<UserProfileRecord | null> => {
      setLastError(null);
      const ar = lang === 'ar';
      const cleanUser = sanitizeUsername(payload.username);
      if (cleanUser.length < 3) {
        setLastError(ar ? 'اسم المستخدم يجب أن يكون 3 أحرف إنجليزية/أرقام على الأقل.' : 'Username must be at least 3 letters/numbers.');
        return null;
      }
      if (payload.password.length < 6) {
        setLastError(ar ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' : 'Password must be at least 6 characters.');
        return null;
      }
      const trimmedEmail = (payload.email || '').trim().toLowerCase();
      const usingRealEmail = trimmedEmail.length > 0;
      if (usingRealEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setLastError(ar ? 'صيغة البريد الإلكتروني غير صحيحة.' : 'Please enter a valid email address.');
        return null;
      }

      const authEmail = usingRealEmail ? trimmedEmail : `${cleanUser}@${SYNTHETIC_DOMAIN}`;
      const displayName = sanitizeDisplayName(payload.username, cleanUser);

      explicitAuthInFlightRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, authEmail, payload.password);
        try {
          await updateProfile(cred.user, { displayName });
        } catch {
          // Non-fatal if display name update fails transiently
        }
        return await ensureProfileDoc(cred.user, {
          displayName,
          username: cleanUser,
          email: usingRealEmail ? trimmedEmail : '',
          provider: usingRealEmail ? 'password' : 'username',
          photoUrl: '',
        });
      } catch (err) {
        setLastError(mapFirebaseAuthError(err, lang));
        return null;
      } finally {
        explicitAuthInFlightRef.current = false;
      }
    },
    [ensureProfileDoc]
  );

  const signInAsGuest = useCallback(
    async (lang: LanguageId = 'en'): Promise<UserProfileRecord | null> => {
      setLastError(null);
      explicitAuthInFlightRef.current = true;
      try {
        const cred = await signInAnonymously(auth);
        return await ensureProfileDoc(cred.user, {
          provider: 'anonymous',
          displayName: 'Guest Pilot',
          username: '',
          email: '',
          photoUrl: '',
        });
      } catch (err) {
        setLastError(mapFirebaseAuthError(err, lang));
        return null;
      } finally {
        explicitAuthInFlightRef.current = false;
      }
    },
    [ensureProfileDoc]
  );

  const signOutUser = useCallback(async () => {
    setLastError(null);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingProgressRef.current = null;
    await signOut(auth);
    setProfile(null);
    setSyncState('idle');
  }, []);

  const updatePilotDisplayName = useCallback(
    async (displayName: string) => {
      const fbUser = auth.currentUser;
      if (!fbUser) return;
      const clean = sanitizeDisplayName(displayName, 'ACE-01');
      try {
        await updateProfile(fbUser, { displayName: clean });
      } catch {
        // ignore transient Auth update error
      }
      await ensureProfileDoc(fbUser, { displayName: clean }).catch(() => {
        // keep optimistic local name
      });
    },
    [ensureProfileDoc]
  );

  const loadCloudProgress = useCallback(async (): Promise<PlayerProgress | null> => {
    const fbUser = auth.currentUser;
    if (!fbUser) return null;
    const progressPath = `users/${fbUser.uid}/private/progress`;
    try {
      const snap = await getDoc(doc(db, 'users', fbUser.uid, 'private', 'progress'));
      if (!snap.exists()) return null;
      const data = snap.data();
      const def = createDefaultProgress();
      return normalizeTodayStats({
        coins: clampInt(data.coins, 0, 50000000, def.coins),
        selectedJetId: typeof data.selectedJetId === 'string' ? getJetSpec(data.selectedJetId).id : def.selectedJetId,
        unlockedJetIds: Array.isArray(data.unlockedJetIds)
          ? Array.from(new Set([...def.unlockedJetIds, ...data.unlockedJetIds.map(String)]))
          : def.unlockedJetIds,
        adProgress: data.adProgress && typeof data.adProgress === 'object' ? (data.adProgress as Record<string, number>) : {},
        claimedMissions: Array.isArray(data.claimedMissions) ? data.claimedMissions.map(String) : [],
        dailyStreakDay: clampInt(data.dailyStreakDay, 0, 7, 0),
        lastDailyClaimDate: typeof data.lastDailyClaimDate === 'string' ? data.lastDailyClaimDate : null,
        stats: {
          ...def.stats,
          ...(data.stats && typeof data.stats === 'object' ? data.stats : {}),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes('offline')) {
        handleFirestoreError(err, OperationType.GET, progressPath);
      }
      return null;
    }
  }, []);

  const saveCloudProgressNow = useCallback(async (progress: PlayerProgress): Promise<boolean> => {
    const fbUser = auth.currentUser;
    if (!fbUser) return false;
    setSyncState('syncing');
    const progressPath = `users/${fbUser.uid}/private/progress`;
    try {
      const payload = serializeProgressDoc(fbUser.uid, progress);
      await setDoc(doc(db, 'users', fbUser.uid, 'private', 'progress'), payload);
      setSyncState('synced');
      return true;
    } catch (err) {
      setSyncState('error');
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes('offline')) {
        console.warn('Cloud progress sync skipped:', msg);
      }
      return false;
    }
  }, []);

  const scheduleCloudProgressSave = useCallback(
    (progress: PlayerProgress) => {
      if (!auth.currentUser) return;
      pendingProgressRef.current = progress;
      if (saveTimerRef.current !== null) return;
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        const snapshot = pendingProgressRef.current;
        pendingProgressRef.current = null;
        if (snapshot) {
          void saveCloudProgressNow(snapshot);
        }
      }, 2000);
    },
    [saveCloudProgressNow]
  );

  const syncCloudLeaderboard = useCallback(
    async (playerName: string, progress: PlayerProgress): Promise<boolean> => {
      const fbUser = auth.currentUser;
      if (!fbUser) return false;
      const lbPath = `leaderboard/${fbUser.uid}`;
      const normalized = normalizeTodayStats(progress);
      const entry = {
        uid: fbUser.uid,
        name: sanitizeDisplayName(playerName || profile?.displayName || fbUser.displayName, 'ACE-01'),
        jetId: getJetSpec(normalized.selectedJetId).id.slice(0, 12),
        wins: clampInt(normalized.stats.wins, 0, 100000, 0),
        coins: clampInt(normalized.coins, 0, 50000000, 0),
        playTimeSec: clampInt(normalized.stats.playTimeSec || 0, 0, 100000000, 0),
        dailyStreak: clampInt(Math.max(1, normalized.stats.bestDailyStreak || normalized.dailyStreakDay || 1), 0, 36500, 1),
        jetsOwned: clampInt(normalized.unlockedJetIds.length, 0, 500, 1),
        adsWatched: clampInt(normalized.stats.totalAdsWatched, 0, 100000, 0),
        missionsDone: clampInt(normalized.claimedMissions.length, 0, 200, 0),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'leaderboard', fbUser.uid), entry);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.toLowerCase().includes('offline')) {
          console.warn('Firestore leaderboard sync failed:', lbPath, msg);
        }
        return false;
      }
    },
    [profile?.displayName]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      syncState,
      lastError,
      clearError,
      signInWithGoogle,
      signInWithIdentifier,
      signUpWithAccount,
      signInAsGuest,
      signOutUser,
      updatePilotDisplayName,
      loadCloudProgress,
      scheduleCloudProgressSave,
      saveCloudProgressNow,
      syncCloudLeaderboard,
    }),
    [
      user,
      profile,
      authReady,
      syncState,
      lastError,
      clearError,
      signInWithGoogle,
      signInWithIdentifier,
      signUpWithAccount,
      signInAsGuest,
      signOutUser,
      updatePilotDisplayName,
      loadCloudProgress,
      scheduleCloudProgressSave,
      saveCloudProgressNow,
      syncCloudLeaderboard,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
