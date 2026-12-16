import { FormEvent, useEffect, useState } from 'react';
import {
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { LOCAL_BRAND_LOGO_URL } from '../data/honeyData';

interface AuthGateProps {
  loading: boolean;
  onOpenStorefront: () => void;
  unauthorizedEmail?: string;
  unverifiedUser?: User;
  onRefreshVerification?: () => Promise<void>;
  onSignOut?: () => void;
}

function getFriendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'অ্যাডমিন আইডি বা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।';
    case 'auth/too-many-requests':
      return 'অতিরিক্ত ভুল চেষ্টার কারণে লগইন সাময়িকভাবে লক করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন বা পাসওয়ার্ড রিসেট করুন।';
    case 'auth/operation-not-allowed':
      return 'Firebase Console → Authentication → Sign-in method এ গিয়ে Email/Password চালু করুন।';
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `এই ডোমেইন (${host}) Google Popup-এর জন্য অনুমোদিত নয়। উপরের Admin ID ও Password দিয়ে লগইন করুন, অথবা Firebase Console → Authentication → Settings → Authorized domains-এ ${host} যোগ করুন।`;
    }
    case 'auth/popup-closed-by-user':
      return 'সাইন-ইন পপআপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।';
    case 'auth/network-request-failed':
      return 'নেটওয়ার্ক সমস্যা হয়েছে। ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন।';
    default:
      return err instanceof Error
        ? err.message
        : 'লগইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।';
  }
}

export function AuthGate({
  loading,
  onOpenStorefront,
  unauthorizedEmail,
  unverifiedUser,
  onRefreshVerification,
  onSignOut,
}: AuthGateProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [sendingVerification, setSendingVerification] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);

  useEffect(() => {
    if (!cooldownUntil) return;
    const tick = () => {
      const remaining = Math.ceil((cooldownUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setCooldownUntil(0);
        setCooldownSec(0);
      } else {
        setCooldownSec(remaining);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  const handlePasswordLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (cooldownSec > 0) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setAuthError('অনুগ্রহ করে আপনার অ্যাডমিন ইমেইল আইডি ও পাসওয়ার্ড লিখুন।');
      return;
    }

    setSigningIn(true);
    setAuthError(null);
    setInfoNotice(null);

    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      setFailedAttempts(0);
      setPassword('');
    } catch (err: unknown) {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      if (nextAttempts >= 5) {
        setCooldownUntil(Date.now() + 30_000);
        setFailedAttempts(0);
      }
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasswordReset = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('পাসওয়ার্ড রিসেট লিংক পেতে আগে আপনার অ্যাডমিন ইমেইল আইডি লিখুন।');
      return;
    }
    setAuthError(null);
    setInfoNotice(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfoNotice(
        'আপনার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে (Inbox / Spam ফোল্ডার চেক করুন)।'
      );
    } catch (err: unknown) {
      setAuthError(getFriendlyAuthError(err));
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleSigningIn(true);
    setAuthError(null);
    setInfoNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setGoogleSigningIn(false);
    }
  };

  const handleSendVerification = async () => {
    if (!unverifiedUser) return;
    setSendingVerification(true);
    setAuthError(null);
    setInfoNotice(null);
    try {
      await sendEmailVerification(unverifiedUser);
      setInfoNotice(
        'ভেরিফিকেশন ইমেইল পাঠানো হয়েছে। ইমেইলের লিংকে ক্লিক করে নিচের "Verify হয়ে গেছে — প্রবেশ করুন" বাটনে ক্লিক করুন।'
      );
    } catch (err: unknown) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setSendingVerification(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!onRefreshVerification) return;
    setCheckingVerification(true);
    setAuthError(null);
    try {
      await onRefreshVerification();
    } finally {
      setCheckingVerification(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary-fixed flex items-center justify-center text-primary animate-pulse">
            <span className="material-symbols-outlined text-2xl">
              admin_panel_settings
            </span>
          </div>
          <p className="text-sm font-medium text-on-surface-variant">
            Verifying admin access...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col lg:flex-row">
      {/* Left Brand Showcase */}
      <div className="lg:w-1/2 bg-gradient-to-br from-primary to-primary-container text-on-primary p-8 sm:p-14 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={LOCAL_BRAND_LOGO_URL}
              alt="Madhu Kanan Emblem"
              className="w-11 h-11 rounded-full object-cover ring-2 ring-white/30"
            />
            <div>
              <span className="font-display text-xl font-bold block leading-tight">
                মধু কানন ERP
              </span>
              <span className="text-xs text-primary-fixed/90">
                Admin Order Management & Finance Suite
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenStorefront}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">
              storefront
            </span>
            <span>Back to Store</span>
          </button>
        </div>

        <div className="my-12 space-y-6 max-w-lg">
          <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-balance">
            Complete Order, Courier & Financial Control in One Workspace
          </h1>
          <p className="text-base text-on-primary/85 leading-relaxed">
            Receive live storefront orders automatically, manage 9-stage
            fulfillment & courier tracking, record BDT (৳) payments, and monitor
            Profit & Loss in real time.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-white/10 border border-white/15">
              <p className="text-sm font-semibold">Zero-Trace Auth</p>
              <p className="text-xs text-on-primary/80 mt-1">
                No passwords or admin IDs are ever stored in site code
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 border border-white/15">
              <p className="text-sm font-semibold">Server-Enforced Security</p>
              <p className="text-xs text-on-primary/80 mt-1">
                Verified on Google Firebase servers with salted hashing
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-on-primary/75 pt-4 border-t border-white/15">
          <span>BDT (৳) • Bangladesh Date Format</span>
          <button
            type="button"
            onClick={onOpenStorefront}
            className="underline hover:text-white transition-colors cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-8 sm:p-14 bg-surface">
        <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/60 rounded-2xl p-8 space-y-6">
          {unverifiedUser ? (
            <>
              <div className="space-y-2">
                <div className="w-11 h-11 rounded-xl bg-primary-fixed text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-2xl">
                    mark_email_unread
                  </span>
                </div>
                <p className="text-xs font-semibold text-primary uppercase tracking-wider pt-1">
                  Email Verification Required
                </p>
                <h2 className="font-display text-2xl font-bold text-on-surface">
                  অ্যাডমিন ইমেইল ভেরিফাই করুন
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  নিরাপত্তার জন্য{' '}
                  <span className="font-semibold text-on-surface">
                    {unverifiedUser.email}
                  </span>{' '}
                  অ্যাকাউন্টটি একবার ভেরিফাই করতে হবে। ভেরিফাই সম্পন্ন হলেই ERP
                  ড্যাশবোর্ড খুলে যাবে।
                </p>
              </div>

              {authError && (
                <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium flex items-start gap-2">
                  <span className="material-symbols-outlined text-base shrink-0">
                    error
                  </span>
                  <span>{authError}</span>
                </div>
              )}

              {infoNotice && (
                <div className="p-3.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed text-xs font-medium flex items-start gap-2">
                  <span className="material-symbols-outlined text-base shrink-0">
                    check_circle
                  </span>
                  <span>{infoNotice}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={sendingVerification}
                  onClick={handleSendVerification}
                  className="w-full py-3 px-5 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:bg-primary-container transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">mail</span>
                  <span>
                    {sendingVerification
                      ? 'পাঠানো হচ্ছে...'
                      : 'ভেরিফিকেশন লিংক পাঠান'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={checkingVerification}
                  onClick={handleCheckVerification}
                  className="w-full py-3 px-5 rounded-xl bg-secondary text-on-secondary font-semibold text-sm hover:bg-on-secondary-container transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">
                    verified
                  </span>
                  <span>
                    {checkingVerification
                      ? 'চেক করা হচ্ছে...'
                      : 'Verify হয়ে গেছে — প্রবেশ করুন'}
                  </span>
                </button>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="w-full py-2.5 px-4 rounded-xl border border-outline-variant text-on-surface-variant font-semibold text-xs hover:bg-surface-container-low transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">
                      logout
                    </span>
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            </>
          ) : unauthorizedEmail ? (
            <>
              <div className="space-y-2">
                <div className="w-11 h-11 rounded-xl bg-error-container text-on-error-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-2xl">
                    gpp_bad
                  </span>
                </div>
                <p className="text-xs font-semibold text-error uppercase tracking-wider pt-1">
                  Access Restricted
                </p>
                <h2 className="font-display text-2xl font-bold text-on-surface">
                  Admin Account Required
                </h2>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  The signed-in account{' '}
                  <span className="font-semibold text-on-surface">
                    ({unauthorizedEmail})
                  </span>{' '}
                  does not have administrator privileges for the ERP dashboard.
                </p>
              </div>

              <div className="space-y-2.5">
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="w-full py-3 px-5 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:bg-primary-container transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg">
                      logout
                    </span>
                    <span>Sign Out & Switch Account</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenStorefront}
                  className="w-full py-3 px-5 rounded-xl border border-outline-variant text-on-surface font-semibold text-sm hover:bg-surface-container-low transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">
                    storefront
                  </span>
                  <span>Return to Storefront</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-primary uppercase tracking-wider">
                  Encrypted Admin Login
                </p>
                <h2 className="font-display text-2xl font-bold text-on-surface">
                  ERP অ্যাডমিন লগইন
                </h2>
                <p className="text-sm text-on-surface-variant">
                  আপনার অ্যাডমিন আইডি (ইমেইল) ও পাসওয়ার্ড দিয়ে নিরাপদে লগইন করুন।
                </p>
              </div>

              {authError && (
                <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium flex items-start gap-2">
                  <span className="material-symbols-outlined text-base shrink-0">
                    error
                  </span>
                  <span>{authError}</span>
                </div>
              )}

              {infoNotice && (
                <div className="p-3.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed text-xs font-medium flex items-start gap-2">
                  <span className="material-symbols-outlined text-base shrink-0">
                    check_circle
                  </span>
                  <span>{infoNotice}</span>
                </div>
              )}

              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold text-on-surface"
                  >
                    অ্যাডমিন আইডি (Email)
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/80 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold text-on-surface"
                    >
                      পাসওয়ার্ড
                    </label>
                    <button
                      type="button"
                      onClick={handlePasswordReset}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      পাসওয়ার্ড ভুলে গেছেন?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••••••"
                      className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/80 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={signingIn || cooldownSec > 0}
                  className="w-full py-3.5 px-5 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:bg-primary-container transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xl">
                    {signingIn ? 'sync' : 'lock_open'}
                  </span>
                  <span>
                    {cooldownSec > 0
                      ? `নিরাপত্তা লক (${cooldownSec}s অপেক্ষা করুন)`
                      : signingIn
                        ? 'যাচাই করা হচ্ছে...'
                        : 'অ্যাডমিন প্যানেলে লগইন করুন'}
                  </span>
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-outline-variant/50" />
                <span className="px-3 text-[11px] font-semibold text-on-surface-variant uppercase">
                  অথবা
                </span>
                <div className="flex-grow border-t border-outline-variant/50" />
              </div>

              <button
                type="button"
                disabled={googleSigningIn}
                onClick={handleGoogleLogin}
                className="w-full py-3 px-5 rounded-xl bg-surface-container-high text-on-surface font-semibold text-sm hover:bg-surface-container-highest transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg text-primary">
                  {googleSigningIn ? 'sync' : 'admin_panel_settings'}
                </span>
                <span>
                  {googleSigningIn
                    ? 'Signing in...'
                    : 'Sign in with Google Admin Account'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenStorefront}
                className="w-full py-2.5 px-4 rounded-xl border border-outline-variant/80 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">
                  arrow_back
                </span>
                <span>Back to Customer Store</span>
              </button>

              <div className="pt-3 border-t border-outline-variant/40 space-y-1.5 text-xs text-on-surface-variant">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary text-base">
                    shield_lock
                  </span>
                  <span>
                    সার্ভার-সাইড এনক্রিপ্টেড প্রমাণীকরণ • কোডে কোনো পাসওয়ার্ড নেই
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-base">
                    cloud_done
                  </span>
                  <span>
                    Real-time sync across storefront orders, stock & accounts
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
