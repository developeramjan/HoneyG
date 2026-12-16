import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { LOCAL_BRAND_LOGO_URL } from '../data/honeyData';

interface AuthGateProps {
  loading: boolean;
  onOpenStorefront: () => void;
  unauthorizedEmail?: string;
  onSignOut?: () => void;
}

export function AuthGate({
  loading,
  onOpenStorefront,
  unauthorizedEmail,
  onSignOut,
}: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Sign-in failed. Please allow popups and try again.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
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
              <p className="text-sm font-semibold">Live Storefront Sync</p>
              <p className="text-xs text-on-primary/80 mt-1">
                Every customer store order arrives here instantly
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 border border-white/15">
              <p className="text-sm font-semibold">Admin-Only Access</p>
              <p className="text-xs text-on-primary/80 mt-1">
                Protected ERP workspace with strict security rules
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
          {unauthorizedEmail ? (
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
              <div className="space-y-2">
                <p className="text-xs font-semibold text-primary uppercase tracking-wider">
                  Admin Login
                </p>
                <h2 className="font-display text-2xl font-bold text-on-surface">
                  Sign in to ERP Dashboard
                </h2>
                <p className="text-sm text-on-surface-variant">
                  Only authorized store administrators can access orders,
                  payments, inventory, and financial reports.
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

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleLogin}
                className="w-full py-3.5 px-5 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:bg-primary-container transition-colors flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">
                  {signingIn ? 'sync' : 'admin_panel_settings'}
                </span>
                <span>
                  {signingIn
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

              <div className="pt-4 border-t border-outline-variant/40 space-y-2 text-xs text-on-surface-variant">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary text-base">
                    verified_user
                  </span>
                  <span>
                    Verified admin authentication & strict Firestore rules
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
