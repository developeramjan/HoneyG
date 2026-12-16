import { useState } from 'react';
import {
  HELPLINE_PRIMARY,
  HELPLINE_SECONDARY,
  WHATSAPP_NUMBER,
} from '../data/honeyData';

interface FooterProps {
  onOpenPolicy: (id: 'privacy' | 'terms' | 'refund') => void;
  onOpenAdmin?: () => void;
  isAuthorizedAdmin?: boolean;
}

export function Footer({
  onOpenPolicy,
  onOpenAdmin,
  isAuthorizedAdmin,
}: FooterProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <footer className="w-full bg-surface-container-low mt-16 pb-20 lg:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* Column 1: Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-bold text-[20px]">
                ম
              </div>
              <span className="text-[26px] text-primary font-bold">
                মধু কানন
              </span>
            </div>
            <p className="text-[14px] leading-relaxed text-on-surface-variant">
              সুন্দরবন ও দিনাজপুরের ফুলবাগান থেকে বাছাইকৃত খাঁটি প্রাকৃতিক মধু সরাসরি
              মৌচাক থেকে সংগ্রহ করে আমরা পৌঁছে দিই আপনার দোরগোড়ায়। কোনো ভেজাল বা
              কৃত্রিম চিনি নেই।
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleShare}
                title="পেজ লিংক কপি করুন"
                aria-label="পেজ লিংক কপি করুন"
                className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">
                  {copiedLink ? 'check' : 'share'}
                </span>
              </button>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="হোয়াটসঅ্যাপ চ্যাট"
                className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-secondary transition-colors"
              >
                <span className="material-symbols-outlined text-lg">chat</span>
              </a>
              <a
                href="mailto:support@madhukanan.com"
                aria-label="ইমেইল করুন"
                className="w-9 h-9 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-lg">mail</span>
              </a>
            </div>
          </div>

          {/* Column 2: Trust Guarantees */}
          <div className="space-y-4">
            <h4 className="text-[20px] text-on-surface font-semibold">
              বিশ্বস্ততার নিশ্চয়তা
            </h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-surface-container-lowest shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                <span className="material-symbols-outlined text-secondary text-2xl shrink-0">
                  verified
                </span>
                <div>
                  <p className="text-[14px] text-on-surface font-semibold">
                    ১০০% খাঁটি ও ল্যাব পরীক্ষিত
                  </p>
                  <p className="text-[12px] text-on-surface-variant">
                    BSTI মানদণ্ডে অনুমোদিত ও সম্পূর্ণ চিনিমুক্ত প্রাকৃতিক নির্যাস
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-xl bg-surface-container-lowest shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                <span className="material-symbols-outlined text-primary text-2xl shrink-0">
                  published_with_changes
                </span>
                <div>
                  <p className="text-[14px] text-on-surface font-semibold">
                    ১০০% মানিব্যাক গ্যারান্টি
                  </p>
                  <p className="text-[12px] text-on-surface-variant">
                    পণ্য পছন্দ না হলে অথবা ভেজাল প্রমাণিত হলে সম্পূর্ণ মূল্য ফেরত
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: Contact & Source */}
          <div className="space-y-4">
            <h4 className="text-[20px] text-on-surface font-semibold">
              যোগাযোগ ও উৎস
            </h4>
            <ul className="space-y-3 text-[14px] text-on-surface-variant">
              <li className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-primary text-xl shrink-0">
                  location_on
                </span>
                <span>
                  সুন্দরবন ও দিনাজপুর সংগৃহীত প্রাকৃতিক মধু সংরক্ষণাগার, ঢাকা,
                  বাংলাদেশ
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-xl shrink-0">
                  call
                </span>
                <span className="tabular-nums">
                  {HELPLINE_PRIMARY}, {HELPLINE_SECONDARY}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-xl shrink-0">
                  mail
                </span>
                <a
                  href="mailto:support@madhukanan.com"
                  className="hover:text-primary transition-colors"
                >
                  support@madhukanan.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-secondary text-xl shrink-0">
                  schedule
                </span>
                <span>প্রতিদিন সকাল ৯টা - রাত ১০টা</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Payment Partners */}
          <div className="space-y-4">
            <h4 className="text-[20px] text-on-surface font-semibold">
              নিরাপদ পেমেন্ট পার্টনার
            </h4>
            <p className="text-[14px] text-on-surface-variant">
              ক্যাশ অন ডেলিভারি ছাড়াও অনলাইন বা মোবাইল ওয়ালেটে পেমেন্ট করার
              সুব্যবস্থা রয়েছে।
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="flex items-center justify-center p-2.5 rounded-lg bg-surface-container-lowest shadow-[0_1px_3px_rgba(0,0,0,0.04)] text-[12px] font-bold text-[#D12053]">
                বিকাশ (bKash)
              </div>
              <div className="flex items-center justify-center p-2.5 rounded-lg bg-surface-container-lowest shadow-[0_1px_3px_rgba(0,0,0,0.04)] text-[12px] font-bold text-[#F7941D]">
                নগদ (Nagad)
              </div>
              <div className="flex items-center justify-center p-2.5 rounded-lg bg-surface-container-lowest shadow-[0_1px_3px_rgba(0,0,0,0.04)] text-[12px] font-bold text-[#8C3494]">
                রকেট (Rocket)
              </div>
              <div className="flex items-center justify-center p-2.5 rounded-lg bg-surface-container-lowest shadow-[0_1px_3px_rgba(0,0,0,0.04)] text-[12px] font-bold text-secondary">
                ক্যাশ অন ডেলিভারি
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-8 mt-8 border-t border-outline-variant/30 flex flex-col md:flex-row items-center justify-between gap-4 text-[14px] text-on-surface-variant">
          <p>© ২০২৬ মধু কানন (Madhu Kanan)। সর্বস্বত্ব সংরক্ষিত।</p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => onOpenPolicy('privacy')}
              className="hover:text-primary transition-colors cursor-pointer"
            >
              গোপনীয়তা নীতি
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicy('terms')}
              className="hover:text-primary transition-colors cursor-pointer"
            >
              শর্তাবলী ও নিয়মাবলী
            </button>
            <button
              type="button"
              onClick={() => onOpenPolicy('refund')}
              className="hover:text-primary transition-colors cursor-pointer"
            >
              রিটার্ন ও রিফান্ড নীতি
            </button>
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1 font-semibold text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">
                  {isAuthorizedAdmin ? 'dashboard' : 'lock'}
                </span>
                <span>{isAuthorizedAdmin ? 'ERP Dashboard' : 'Admin Login'}</span>
              </button>
            )}
            <a
              href="./madhu-kanan-erp-theme.zip"
              download="madhu-kanan-erp-theme.zip"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:text-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-base">
                folder_zip
              </span>
              <span>WP Theme (.zip)</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
