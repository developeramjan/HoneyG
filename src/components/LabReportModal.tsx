import { useEffect } from 'react';
import { LAB_REPORT_METRICS, WHATSAPP_NUMBER } from '../data/honeyData';

interface LabReportModalProps {
  open: boolean;
  onClose: () => void;
  onOrderClick: () => void;
}

export function LabReportModal({
  open,
  onClose,
  onOrderClick,
}: LabReportModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lab-report-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-surface-container-lowest shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-secondary to-on-secondary-container text-on-secondary px-6 py-5 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-secondary-fixed">
              <span className="material-symbols-outlined icon-filled text-base">
                verified
              </span>
              <span>ব্যাচ নং: SB-2026-KHALISHA-04 • BSTI মানদণ্ড অনুযায়ী পরীক্ষিত</span>
            </div>
            <h3 id="lab-report-title" className="text-[22px] font-bold">
              মধু বিশুদ্ধতা ল্যাব টেস্ট রিপোর্ট
            </h3>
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

        <div className="p-6 overflow-y-auto space-y-5">
          <p className="text-[14px] text-on-surface-variant leading-relaxed">
            সুন্দরবন ম্যানগ্রোভ ফরেস্ট থেকে সংগৃহীত প্রতিটি লটের কাঁচা মধু সরকারি ও
            স্বীকৃত খাদ্য পরীক্ষাগারে যাচাই করা হয়। নিচের ফলাফল আমাদের বর্তমান ব্যাচের
            বিশুদ্ধতার প্রমাণ:
          </p>

          <div className="overflow-x-auto rounded-2xl border border-outline-variant/40">
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="bg-surface-container-low text-on-surface font-bold">
                  <th className="py-3 px-4">পরীক্ষার মানদণ্ড</th>
                  <th className="py-3 px-4">আদর্শ সীমা</th>
                  <th className="py-3 px-4">প্রাপ্ত ফলাফল</th>
                  <th className="py-3 px-4">অবস্থান</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {LAB_REPORT_METRICS.map((row) => (
                  <tr key={row.parameter} className="hover:bg-surface-container-low/40">
                    <td className="py-3 px-4 font-medium text-on-surface">
                      {row.parameter}
                    </td>
                    <td className="py-3 px-4 text-on-surface-variant tabular-nums">
                      {row.standardLimit}
                    </td>
                    <td className="py-3 px-4 font-bold text-primary tabular-nums">
                      {row.observedResult}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-[12px] font-bold text-secondary">
                        <span className="material-symbols-outlined icon-filled text-sm">
                          check_circle
                        </span>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-xl bg-primary-fixed/35 text-[13px] text-on-primary-fixed leading-relaxed flex items-start gap-2.5">
            <span className="material-symbols-outlined text-primary text-xl shrink-0">
              info
            </span>
            <span>
              প্রতিটি ১ কেজি ও ২ কেজি প্যাকেজের পার্সেলের সাথে এই ল্যাব টেস্ট
              রিপোর্টের মুদ্রিত কপি পাঠানো হয়।
            </span>
          </div>
        </div>

        <div className="px-6 py-4 bg-surface-container-low flex flex-wrap items-center justify-between gap-3">
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
              'ল্যাব টেস্ট রিপোর্টের PDF কপি দেখতে চাই'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-lowest text-secondary text-[14px] font-bold shadow-sm hover:bg-secondary/10 transition-colors"
          >
            <span className="material-symbols-outlined text-lg">chat</span>
            <span>WhatsApp-এ মূল কপি চান</span>
          </a>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOrderClick();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-[14px] font-bold hover:bg-primary-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">
              shopping_bag
            </span>
            <span>এখনই অর্ডার করুন</span>
          </button>
        </div>
      </div>
    </div>
  );
}
