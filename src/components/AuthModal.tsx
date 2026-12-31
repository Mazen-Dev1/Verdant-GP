import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import { LanguageId, getTranslations, isRtlLanguage } from '../game/i18n';
import { PlayerProgress } from '../game/progression';
import { useAuth } from '../contexts/AuthContext';

interface AuthModalProps {
  language: LanguageId;
  playerName: string;
  progress: PlayerProgress;
  onClose: () => void;
  onSignedInSync?: (displayName: string) => void;
}

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.1-1.6H12z"
    />
    <path
      fill="#34A853"
      d="M3.6 7.3l3.2 2.3C7.6 7.5 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.8z"
    />
    <path
      fill="#FBBC05"
      d="M12 21.5c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.6-1.7-5.4-4l-3.2 2.5c1.5 3.1 4.8 5.2 8.6 5.2z"
    />
    <path
      fill="#4285F4"
      d="M21.1 12.3c0-.6-.1-1.1-.1-1.6H12v3.9h5.4c-.3 1.4-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 2.9-4.1 2.9-7.8z"
    />
  </svg>
);

export const AuthModal: React.FC<AuthModalProps> = ({
  language,
  playerName,
  progress,
  onClose,
  onSignedInSync,
}) => {
  const t = getTranslations(language);
  const rtl = isRtlLanguage(language);
  const {
    user,
    profile,
    syncState,
    lastError,
    clearError,
    signInWithGoogle,
    signInWithIdentifier,
    signUpWithAccount,
    signInAsGuest,
    signOutUser,
    saveCloudProgressNow,
    syncCloudLeaderboard,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busyAction, setBusyAction] = useState<'google' | 'form' | 'guest' | 'sync' | 'signout' | null>(null);
  const [syncOk, setSyncOk] = useState(false);

  const handleGoogle = async () => {
    setBusyAction('google');
    try {
      const rec = await signInWithGoogle(language);
      if (rec) {
        onSignedInSync?.(rec.displayName);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleGuest = async () => {
    setBusyAction('guest');
    try {
      const rec = await signInAsGuest(language);
      if (rec) {
        onSignedInSync?.(rec.displayName);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('form');
    try {
      if (mode === 'signin') {
        const rec = await signInWithIdentifier(identifier, password, language);
        if (rec) {
          onSignedInSync?.(rec.displayName);
        }
      } else {
        const rec = await signUpWithAccount({ username, email, password }, language);
        if (rec) {
          onSignedInSync?.(rec.displayName);
        }
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleManualSync = async () => {
    setBusyAction('sync');
    try {
      const okProg = await saveCloudProgressNow(progress);
      const okLb = await syncCloudLeaderboard(playerName || profile?.displayName || 'ACE-01', progress);
      if (okProg || okLb) {
        setSyncOk(true);
        window.setTimeout(() => setSyncOk(false), 2200);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSignOut = async () => {
    setBusyAction('signout');
    try {
      await signOutUser();
    } finally {
      setBusyAction(null);
    }
  };

  const providerLabel =
    profile?.provider === 'google'
      ? t.authProviderGoogle
      : profile?.provider === 'username'
      ? t.authProviderUsername
      : profile?.provider === 'anonymous'
      ? t.authProviderGuest
      : t.authProviderEmail;

  const initials = (profile?.displayName || playerName || 'AC')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.authTitle}
    >
      <div className="verdant-scroll flex max-h-[90dvh] w-full max-w-[460px] flex-col overflow-y-auto rounded-3xl border border-white/12 bg-[#060c10]/96 p-5 shadow-[0_28px_90px_rgba(0,0,0,0.88)] sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-400/12 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight text-[#f6faf7]">
                {t.authTitle}
              </h2>
              <p className="mt-0.5 text-[11.5px] text-[#c7ddd0]/65">{t.authSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 text-[#dcece2]/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Signed-In Profile View */}
        {user && profile ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-400/28 bg-emerald-500/[0.08] p-4">
              {profile.photoUrl ? (
                <img
                  src={profile.photoUrl}
                  alt={profile.displayName}
                  className="h-13 w-13 rounded-2xl border border-white/15 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-400/18 font-racing text-base font-bold text-emerald-200">
                  {initials}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-base font-bold text-[#f6faf7]">
                  {profile.displayName}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#c7ddd0]/72">
                  <span className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-semibold text-emerald-200">
                    {providerLabel}
                  </span>
                  {profile.email && (
                    <span className="truncate opacity-80">{profile.email}</span>
                  )}
                  {!profile.email && profile.username && (
                    <span className="truncate opacity-80">@{profile.username}</span>
                  )}
                </div>
              </div>
            </div>

            {profile.provider === 'anonymous' && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-500/[0.08] px-3.5 py-2.5 text-[11.5px] leading-snug text-amber-100/85">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>{t.authGuestHint}</span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/8 bg-white/[0.025] p-3 text-center font-racing">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#cfe2d5]/55">{t.lbCoins}</div>
                <div className="mt-0.5 text-sm font-bold text-amber-200">{progress.coins.toLocaleString()}</div>
              </div>
              <div className="border-x border-white/8">
                <div className="text-[10px] uppercase tracking-wider text-[#cfe2d5]/55">{t.lbWins}</div>
                <div className="mt-0.5 text-sm font-bold text-emerald-300">{progress.stats.wins}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#cfe2d5]/55">{t.lbJets}</div>
                <div className="mt-0.5 text-sm font-bold text-sky-300">{progress.unlockedJetIds.length}</div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-[#dcece2]/85">
                <Cloud className="h-4 w-4 text-emerald-300" />
                <span>
                  {syncOk || syncState === 'synced'
                    ? t.authSynced
                    : syncState === 'syncing'
                    ? t.authSyncing
                    : syncState === 'error'
                    ? t.authSyncError
                    : t.authSyncNow}
                </span>
              </span>
              {(syncOk || syncState === 'synced') && (
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              )}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleManualSync()}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 text-sm font-bold text-[#04130c] transition-colors hover:bg-emerald-300 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${busyAction === 'sync' ? 'animate-spin' : ''}`} />
                <span>{t.authSyncNow}</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleSignOut()}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/25 bg-rose-500/[0.08] text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/18 disabled:opacity-60 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.authSignOut}</span>
              </button>
            </div>
          </div>
        ) : (
          /* Signed-Out Multi-Option Login View */
          <div className="mt-5 space-y-4">
            {/* Google Sign-In Button */}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleGoogle()}
              className="flex h-11.5 w-full items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-white text-sm font-bold text-[#111827] shadow-lg transition-transform hover:bg-slate-100 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {busyAction === 'google' ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin text-[#111827]" />
              ) : (
                <GoogleMark />
              )}
              <span>{t.authGoogle}</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#cfe2d5]/45">
                {t.authOr}
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            {/* Mode Switch: Sign In vs Create Account */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-black/50 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  clearError();
                }}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-emerald-400 text-[#04130c]'
                    : 'text-[#d1e4d7]/72 hover:text-white'
                }`}
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span>{t.authTabSignIn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  clearError();
                }}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-emerald-400 text-[#04130c]'
                    : 'text-[#d1e4d7]/72 hover:text-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{t.authTabSignUp}</span>
              </button>
            </div>

            {lastError && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-2.5 text-[11.5px] leading-snug text-rose-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{lastError}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmitForm(e)} className="space-y-3">
              {mode === 'signin' ? (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#d2e4d8]/80">
                    {t.authIdentifierLabel}
                  </label>
                  <div className="relative flex items-center">
                    <UserIcon className="pointer-events-none absolute start-3 h-4 w-4 text-[#c7ddd0]/45" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={t.authIdentifierPlaceholder}
                      className="h-10.5 w-full rounded-xl border border-white/12 bg-black/50 ps-9.5 pe-3 text-sm text-white placeholder:text-white/30 focus:border-emerald-400/60 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#d2e4d8]/80">
                      {t.authUsernameLabel}
                    </label>
                    <div className="relative flex items-center">
                      <UserIcon className="pointer-events-none absolute start-3 h-4 w-4 text-[#c7ddd0]/45" />
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={20}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={t.authUsernamePlaceholder}
                        className="h-10.5 w-full rounded-xl border border-white/12 bg-black/50 ps-9.5 pe-3 text-sm text-white placeholder:text-white/30 focus:border-emerald-400/60 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#d2e4d8]/80">
                      {t.authEmailOptionalLabel}
                    </label>
                    <div className="relative flex items-center">
                      <Mail className="pointer-events-none absolute start-3 h-4 w-4 text-[#c7ddd0]/45" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t.authEmailPlaceholder}
                        className="h-10.5 w-full rounded-xl border border-white/12 bg-black/50 ps-9.5 pe-3 text-sm text-white placeholder:text-white/30 focus:border-emerald-400/60 focus:outline-none"
                      />
                    </div>
                    <p className="mt-1 text-[10.5px] text-[#c7ddd0]/50">{t.authUsernameNote}</p>
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#d2e4d8]/80">
                  {t.authPasswordLabel}
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.authPasswordPlaceholder}
                    className="h-10.5 w-full rounded-xl border border-white/12 bg-black/50 ps-3.5 pe-10 text-sm text-white placeholder:text-white/30 focus:border-emerald-400/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute end-2.5 flex h-7 w-7 items-center justify-center rounded-lg text-[#c7ddd0]/60 hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busyAction !== null}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 text-sm font-bold text-[#04130c] transition-colors hover:bg-emerald-300 disabled:opacity-60 cursor-pointer"
              >
                {busyAction === 'form' && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{mode === 'signin' ? t.authSignInBtn : t.authCreateBtn}</span>
              </button>
            </form>

            {/* Guest / Anonymous Login Option */}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleGuest()}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.04] text-xs font-semibold text-[#e6f3ea] transition-colors hover:bg-white/10 disabled:opacity-60 cursor-pointer"
            >
              {busyAction === 'guest' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UserIcon className="h-3.5 w-3.5 text-sky-300" />
              )}
              <span>{t.authGuestBtn}</span>
            </button>

            <p className="rounded-xl border border-sky-400/18 bg-sky-500/[0.06] px-3 py-2 text-[10.5px] leading-relaxed text-sky-100/75">
              {t.authConsoleTip}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
