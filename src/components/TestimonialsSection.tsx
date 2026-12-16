import { useState } from 'react';
import { PackageId, TESTIMONIALS } from '../data/honeyData';

type ReviewFilter = 'all' | PackageId;

const FILTER_TABS: { id: ReviewFilter; label: string }[] = [
  { id: 'all', label: 'সকল মতামত' },
  { id: 'pack1kg', label: '১ কেজি প্যাক' },
  { id: 'pack2kg', label: '২ কেজি প্যাক' },
  { id: 'pack500', label: '৫০০ গ্রাম প্যাক' },
];

export function TestimonialsSection() {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const visibleTestimonials =
    filter === 'all'
      ? TESTIMONIALS
      : TESTIMONIALS.filter((item) => item.packageId === filter);

  return (
    <section
      id="reviews"
      className="w-full py-16 bg-surface scroll-mt-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[12px] font-semibold tracking-wide">
            বাস্তব অভিজ্ঞতা
          </span>
          <h2 className="text-[28px] sm:text-[36px] leading-tight font-bold text-on-surface">
            সন্তুষ্ট গ্রাহকদের আন্তরিক মতামত
          </h2>
          <p className="text-[16px] leading-[26px] text-on-surface-variant">
            আমাদের খাঁটি মধুর স্বাদ নিয়ে গ্রাহকদের নিজস্ব অনুভূতি ও প্রতিক্রিয়া।
          </p>
        </div>

        {/* Interactive Package Filter */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-4 py-1.5 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          className={`grid grid-cols-1 ${
            visibleTestimonials.length === 1
              ? 'max-w-xl mx-auto'
              : 'md:grid-cols-3'
          } gap-6`}
        >
          {visibleTestimonials.map((review) => (
            <div
              key={review.id}
              className="p-6 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex items-center text-tertiary"
                    aria-label={`${review.rating} স্টার`}
                  >
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <span
                        key={idx}
                        className="material-symbols-outlined icon-filled text-lg"
                      >
                        star
                      </span>
                    ))}
                  </div>
                  <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary text-[12px] font-semibold">
                    {review.verifiedLabel}
                  </span>
                </div>
                <p className="text-[16px] leading-[26px] text-on-surface italic">
                  {review.quote}
                </p>
              </div>

              <div className="pt-4 flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-full ${review.avatarBg} ${review.avatarColor} font-bold flex items-center justify-center text-[18px] shrink-0`}
                >
                  {review.initials}
                </div>
                <div>
                  <p className="text-[16px] font-bold text-on-surface">
                    {review.name}
                  </p>
                  <p className="text-[12px] text-on-surface-variant">
                    {review.location} • {review.packageLabel}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
