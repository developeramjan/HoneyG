import { FormEvent, useEffect, useRef, useState } from 'react';
import { verifyMasterPasscode } from '../../utils/masterVault';

interface MasterPasswordModalProps {
  open: boolean;
  actionLabel: string;
  onApprove: () => void;
  onCancel: () => void;
}

export function MasterPasswordModal({
  open,
  actionLabel,
  onApprove,
  onCancel,
}: MasterPasswordModalProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedCount, setFailedCount] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [lockSeconds, setLockSeconds] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setPasscode('');
      setShowPasscode(false);
      setError(null);
      const t = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!lockedUntil) return;
    const update = () => {
      const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setLockedUntil(0);
        setLockSeconds(0);
      } else {
        setLockSeconds(remaining);
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [lockedUntil]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (verifying || lockSeconds > 0) return;

    if (!passcode.trim()) {
      setError('অনুগ্রহ করে মাস্টার পাসওয়ার্ড লিখুন।');
      return;
    }

    setVerifying(true);
    setError(null);

    try {
      const ok = await verifyMasterPasscode(passcode);
      setPasscode('');
      if (ok) {
        setFailedCount(0);
        onApprove();
      } else {
        const nextFails = failedCount + 1;
        setFailedCount(nextFails);
        if (nextFails >= 5) {
          setLockedUntil(Date.now() + 60_000);
          setFailedCount(0);
          setError(
            'অতিরিক্ত ভুল মাস্টার পাসওয়ার্ডের কারণে ৬০ সেকেন্ডের জন্য লক করা হয়েছে।'
          );
        } else {
          setError(
            `মাস্টার পাসওয়ার্ড সঠিক নয়। (বাকি চেষ্টা: ${5 - nextFails} বার)`
          );
        }
      }
    } catch {
      setPasscode('');
      setError('যাচাই করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="master-pw-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/70 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-primary to-primary-container text-on-primary flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-2xl">
              encrypted
            </span>
            <div>
              <h3
                id="master-pw-title"
                className="text-base font-bold leading-tight"
              >
                মাস্টার পাসওয়ার্ড যাচাই
              </h3>
              <p className="text-[11px] text-on-primary/85">
                যেকোনো তথ্য পরিবর্তনের আগে অনুমোদন প্রয়োজন
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={verifying}
            onClick={() => {
              setPasscode('');
              onCancel();
            }}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-on-primary cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs text-on-surface-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-base text-primary shrink-0">
              edit_document
            </span>
            <span>
              কার্যক্রম:{' '}
              <strong className="text-on-surface">{actionLabel}</strong>
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-semibold flex items-start gap-2">
              <span className="material-symbols-outlined text-base shrink-0">
                gpp_bad
              </span>
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="erp-master-passcode"
              className="block text-xs font-semibold text-on-surface"
            >
              মাস্টার পাসওয়ার্ড লিখুন
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="erp-master-passcode"
                type={showPasscode ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="one-time-code"
                value={passcode}
                disabled={verifying || lockSeconds > 0}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••"
                className="w-full pl-3.5 pr-11 py-3 rounded-xl bg-surface-container-low border border-outline-variant/80 text-base tracking-[0.25em] font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={
                  showPasscode ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">
                  {showPasscode ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={verifying}
              onClick={() => {
                setPasscode('');
                onCancel();
              }}
              className="px-4 py-2.5 rounded-xl border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer disabled:opacity-50"
            >
              বাতিল করুন
            </button>
            <button
              type="submit"
              disabled={verifying || lockSeconds > 0}
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-base">
                {verifying ? 'sync' : 'verified_user'}
              </span>
              <span>
                {lockSeconds > 0
                  ? `লক (${lockSeconds}s)`
                  : verifying
                    ? 'যাচাই হচ্ছে...'
                    : 'নিশ্চিত করুন ও সেভ করুন'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
