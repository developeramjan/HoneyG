import { useState } from 'react';
import {
  LOCAL_HERO_JAR_URL,
  STITCH_HERO_JAR_URL,
  WHATSAPP_NUMBER,
} from '../data/honeyData';

interface HeroSectionProps {
  onOrderClick: () => void;
  onOpenLabReport: () => void;
}

export function HeroSection({ onOrderClick, onOpenLabReport }: HeroSectionProps) {
  const [heroImgSrc, setHeroImgSrc] = useState(STITCH_HERO_JAR_URL);

  return (
    <>
      {/* Top Trust Micro Bar */}
      <section className="w-full bg-surface-container-high py-2.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-[12px] leading-4 font-semibold text-on-surface-variant">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined icon-filled text-secondary text-sm">
              eco
            </span>
            <span className="font-medium text-on-surface">
              সুন্দরবন ম্যানগ্রোভ ফরেস্টের ১০০% বুনো মধু সংগ্রহ ২০২৪
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-secondary" />
              স্টক সীমিত - দ্রুত অর্ডার করুন
            </span>
            <span className="hidden md:inline text-outline-variant">|</span>
            <button
              type="button"
              onClick={onOpenLabReport}
              className="hidden md:flex items-center gap-1 hover:text-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-primary text-sm">
                verified_user
              </span>
              <span className="underline decoration-outline-variant underline-offset-2">
                ল্যাব টেস্ট রিপোর্ট সহ পাঠানো হয়
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="relative w-full py-10 md:py-16 overflow-hidden bg-gradient-to-b from-surface via-surface-container-low/40 to-surface">
        {/* Subtle Golden Glow Backdrop */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[450px] bg-primary-fixed/30 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Text Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary/10 text-secondary text-[12px] font-semibold">
                <span className="material-symbols-outlined icon-filled text-base">
                  workspace_premium
                </span>
                <span>প্রাকৃতিক কাঁচা মধু • সম্পূর্ণ অপরিশোধিত ও খাঁটি</span>
              </div>

              <h1 className="text-[28px] sm:text-[36px] leading-[1.28] text-on-background font-bold tracking-tight">
                সুন্দরবনের শতভাগ খাঁটি ও{' '}
                <span className="text-primary underline decoration-primary-fixed decoration-4 underline-offset-8">
                  প্রাকৃতিক বুনো মধু
                </span>{' '}
                — সরাসরি মৌয়ালদের থেকে সংগৃহীত
              </h1>

              <p className="text-[17px] sm:text-[18px] leading-[30px] text-on-surface-variant max-w-2xl">
                কোনো প্রকার ভেজাল বা কৃত্রিম চিনিমুক্ত, ল্যাব-পরীক্ষিত খাঁটি কাঁচা মধু।
                আপনার ও পরিবারের সুস্থতায় রোগ প্রতিরোধ ক্ষমতা গড়ে তোলার প্রাকৃতিক মিষ্টির
                সর্বোত্তম উৎস।
              </p>

              {/* Key Trust Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col gap-1 items-start">
                  <span className="material-symbols-outlined icon-filled text-secondary text-2xl">
                    check_circle
                  </span>
                  <span className="text-[12px] leading-4 text-on-surface font-semibold">
                    ১০০% গ্যারান্টিযুক্ত খাঁটি
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col gap-1 items-start">
                  <span className="material-symbols-outlined text-primary text-2xl">
                    local_shipping
                  </span>
                  <span className="text-[12px] leading-4 text-on-surface font-semibold">
                    ক্যাশ অন ডেলিভারি
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col gap-1 items-start">
                  <span className="material-symbols-outlined text-tertiary text-2xl">
                    published_with_changes
                  </span>
                  <span className="text-[12px] leading-4 text-on-surface font-semibold">
                    পছন্দ না হলে মূল্য ফেরত
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col gap-1 items-start">
                  <span className="material-symbols-outlined text-secondary text-2xl">
                    redeem
                  </span>
                  <span className="text-[12px] leading-4 text-on-surface font-semibold">
                    ফ্রি ডেলিভারি (২ কেজিতে)
                  </span>
                </div>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-4">
                <button
                  type="button"
                  onClick={onOrderClick}
                  className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-primary text-on-primary text-[16px] font-semibold shadow-lg shadow-primary/25 hover:bg-primary-container transition-all transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-xl">
                    shopping_cart_checkout
                  </span>
                  <span>এখনই অর্ডার করুন</span>
                </button>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    'আমি সুন্দরবনের খাঁটি মধু অর্ডার করতে চাই'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-secondary text-on-secondary text-[16px] font-semibold shadow-md hover:bg-on-secondary-container transition-all whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-xl">chat</span>
                  <span>সরাসরি WhatsApp করুন</span>
                </a>
              </div>

              {/* Proof Meter */}
              <div className="flex flex-wrap items-center gap-3 pt-2 text-[12px] font-semibold text-on-surface-variant">
                <div className="flex items-center text-tertiary" aria-label="৫ স্টার রেটিং">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <span
                      key={idx}
                      className="material-symbols-outlined icon-filled text-base"
                    >
                      star
                    </span>
                  ))}
                </div>
                <span className="font-semibold text-on-surface tabular-nums">
                  ৪.৯/৫ রেটিং
                </span>
                <span className="text-outline-variant">•</span>
                <span>১২,৫০০+ পরিবারকে সুস্থ রাখছি</span>
              </div>
            </div>

            {/* Product Image & Trust Badges */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <div className="relative w-full max-w-md rounded-2xl overflow-hidden shadow-2xl bg-surface-container-lowest">
                <img
                  src={heroImgSrc}
                  alt="সুন্দরবনের খাঁটি বুনো মধু জার"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (heroImgSrc !== LOCAL_HERO_JAR_URL) {
                      setHeroImgSrc(LOCAL_HERO_JAR_URL);
                    }
                  }}
                  className="w-full h-[460px] object-cover object-center transform hover:scale-105 transition-transform duration-700"
                />

                {/* Badges Floating Over Image */}
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={onOpenLabReport}
                    className="px-3 py-1.5 rounded-lg bg-surface-container-lowest/90 backdrop-blur-md text-secondary text-[12px] font-bold flex items-center gap-1.5 shadow-md hover:bg-surface-container-lowest transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined icon-filled text-base text-secondary">
                      verified
                    </span>
                    <span>BSTI টেস্টেড ও অনুমোদিত</span>
                  </button>
                  <div className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-[12px] font-bold flex items-center gap-1.5 shadow-md">
                    <span className="material-symbols-outlined text-base">spa</span>
                    <span>১০০% কাঁচা ও অপরিশোধিত</span>
                  </div>
                </div>

                <div className="absolute bottom-4 right-4 px-3.5 py-2 rounded-xl bg-surface-container-lowest/95 backdrop-blur-md shadow-lg flex items-center gap-2">
                  <span className="material-symbols-outlined icon-filled text-tertiary text-2xl">
                    star
                  </span>
                  <div>
                    <p className="text-[12px] font-bold text-on-surface leading-tight">
                      গ্রাহক সন্তুষ্টি
                    </p>
                    <p className="text-[20px] font-bold text-primary leading-none tabular-nums">
                      ৪.৯ / ৫
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
