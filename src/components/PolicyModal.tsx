import { useEffect } from 'react';
import {
  OrderRecord,
  POLICIES,
  formatBanglaCurrency,
  toBanglaDigits,
} from '../data/honeyData';

interface PolicyModalProps {
  policyId: 'privacy' | 'terms' | 'refund' | null;
  onClose: () => void;
}

export function PolicyModal({ policyId, onClose }: PolicyModalProps) {
  useEffect(() => {
    if (!policyId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [policyId, onClose]);

  if (!policyId) return null;

  const policy = POLICIES[policyId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-surface-container-lowest shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 bg-surface-container-low flex items-start justify-between gap-4">
          <div>
            <h3 id="policy-modal-title" className="text-[20px] font-bold text-on-surface">
              {policy.title}
            </h3>
            <p className="text-[13px] text-on-surface-variant mt-0.5">
              {policy.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <div className="p-6 space-y-4">
          {policy.points.map((pt) => (
            <div key={pt.heading} className="space-y-1">
              <h4 className="text-[15px] font-bold text-primary">
                {pt.heading}
              </h4>
              <p className="text-[14px] text-on-surface-variant leading-relaxed">
                {pt.body}
              </p>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 bg-surface-container-low flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[14px] font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            বুঝেছি
          </button>
        </div>
      </div>
    </div>
  );
}

interface RecentOrderModalProps {
  order: OrderRecord | null;
  open: boolean;
  onClose: () => void;
}

export function RecentOrderModal({
  order,
  open,
  onClose,
}: RecentOrderModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recent-order-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-surface-container-lowest shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 bg-secondary text-on-secondary flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined icon-filled text-2xl">
              receipt_long
            </span>
            <div>
              <h3 id="recent-order-title" className="text-[18px] font-bold">
                অর্ডার রসিদ #{order.orderId}
              </h3>
              <p className="text-[12px] text-secondary-fixed">{order.createdAt}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <div className="p-6 space-y-3 text-[14px]">
          <div className="flex justify-between gap-4">
            <span className="text-on-surface-variant">গ্রাহকের নাম:</span>
            <span className="font-semibold text-on-surface">
              {order.customerName}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-on-surface-variant">মোবাইল:</span>
            <span className="font-semibold text-on-surface tabular-nums">
              {order.customerPhone}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-on-surface-variant">ঠিকানা:</span>
            <span className="font-medium text-on-surface text-right">
              {order.customerAddress}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-on-surface-variant">প্যাকেজ:</span>
            <span className="font-semibold text-on-surface text-right">
              {order.packageName} ({toBanglaDigits(order.quantity)} টি)
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-on-surface-variant">ডেলিভারি চার্জ:</span>
            <span className="font-semibold text-secondary tabular-nums">
              {order.deliveryFee === 0
                ? 'ফ্রি'
                : formatBanglaCurrency(order.deliveryFee)}
            </span>
          </div>
          <div className="pt-3 border-t border-outline-variant/30 flex justify-between gap-4 text-[17px] font-bold">
            <span className="text-on-surface">সর্বমোট বিল:</span>
            <span className="text-primary tabular-nums">
              {formatBanglaCurrency(order.totalAmount)}
            </span>
          </div>
        </div>

        <div className="px-6 py-4 bg-surface-container-low flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary text-on-primary text-[14px] font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
