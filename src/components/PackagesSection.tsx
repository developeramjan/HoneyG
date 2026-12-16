import {
  HONEY_PACKAGES,
  PackageId,
  formatBanglaCurrency,
} from '../data/honeyData';

interface PackagesSectionProps {
  selectedPackageId: PackageId;
  onSelectPackage: (packageId: PackageId) => void;
}

export function PackagesSection({
  selectedPackageId,
  onSelectPackage,
}: PackagesSectionProps) {
  const getBadgeClasses = (tone: 'neutral' | 'secondary' | 'tertiary') => {
    if (tone === 'secondary') {
      return 'bg-secondary-fixed text-on-secondary-fixed';
    }
    if (tone === 'tertiary') {
      return 'bg-tertiary-fixed text-on-tertiary-fixed';
    }
    return 'bg-surface-container-high text-on-surface-variant';
  };

  const getDiscountClasses = (tone: 'neutral' | 'secondary' | 'tertiary') => {
    if (tone === 'secondary') {
      return 'bg-secondary-fixed text-secondary';
    }
    if (tone === 'tertiary') {
      return 'bg-tertiary-fixed text-tertiary';
    }
    return 'bg-primary-fixed text-primary';
  };

  const getCtaClasses = (
    tone: 'neutral' | 'primary' | 'secondary',
    isSelected: boolean
  ) => {
    if (tone === 'primary') {
      return 'w-full py-4 px-4 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-[16px] font-bold shadow-lg shadow-primary/30 transition-all text-center flex items-center justify-center gap-2 cursor-pointer';
    }
    if (tone === 'secondary') {
      return 'w-full py-3.5 px-4 rounded-xl bg-secondary text-on-secondary hover:bg-on-secondary-container text-[16px] font-bold transition-all text-center flex items-center justify-center gap-2 shadow-md cursor-pointer';
    }
    return `w-full py-3.5 px-4 rounded-xl ${
      isSelected
        ? 'bg-primary text-on-primary'
        : 'bg-surface-container-high hover:bg-primary hover:text-on-primary text-on-surface'
    } text-[16px] font-bold transition-all text-center flex items-center justify-center gap-2 cursor-pointer`;
  };

  return (
    <section
      id="packages"
      className="w-full py-16 bg-surface scroll-mt-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <span className="inline-block px-3.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-[12px] font-semibold tracking-wide">
            সীমিত সময়ের অফার
          </span>
          <h2 className="text-[28px] sm:text-[36px] leading-tight font-bold text-on-surface">
            আমাদের সেরা প্যাকেজ ও বিশেষ ছাড়
          </h2>
          <p className="text-[16px] leading-[26px] text-on-surface-variant">
            পছন্দের প্যাকেজটি বেছে নিন এবং সরাসরি আপনার ঠিকানায় ক্যাশ অন ডেলিভারিতে
            অর্ডার করুন।
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {HONEY_PACKAGES.map((pkg) => {
            const isSelected = selectedPackageId === pkg.id;
            return (
              <div
                key={pkg.id}
                className={`rounded-2xl bg-surface-container-lowest p-6 sm:p-8 flex flex-col justify-between transition-all relative overflow-hidden ${
                  pkg.featured
                    ? 'shadow-xl lg:-translate-y-2 ring-2 ring-primary/25'
                    : isSelected
                      ? 'shadow-lg ring-2 ring-primary/40'
                      : 'shadow-sm hover:shadow-xl'
                }`}
              >
                {pkg.featuredBanner && (
                  <div className="absolute top-0 inset-x-0 bg-primary text-on-primary text-center py-1.5 text-[12px] font-bold tracking-wider">
                    {pkg.featuredBanner}
                  </div>
                )}

                <div className={`space-y-4 ${pkg.featured ? 'pt-4' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`inline-block px-3 py-1 rounded-md text-[12px] font-semibold ${getBadgeClasses(
                        pkg.badgeTone
                      )}`}
                    >
                      {pkg.badge}
                    </div>
                    {isSelected && (
                      <span className="text-[12px] font-bold text-primary flex items-center gap-1">
                        <span className="material-symbols-outlined icon-filled text-sm">
                          check_circle
                        </span>
                        নির্বাচিত
                      </span>
                    )}
                  </div>

                  <h3 className="text-[24px] sm:text-[26px] leading-tight font-bold text-on-surface">
                    {pkg.name}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-on-surface-variant">
                    {pkg.description}
                  </p>

                  <div className="pt-2 pb-4 flex flex-wrap items-baseline gap-2">
                    <span className="text-[34px] sm:text-[36px] leading-none font-bold text-primary tabular-nums">
                      {formatBanglaCurrency(pkg.price)}
                    </span>
                    <span className="text-on-surface-variant/70 line-through text-[16px] tabular-nums">
                      {formatBanglaCurrency(pkg.originalPrice)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[12px] font-semibold ${getDiscountClasses(
                        pkg.badgeTone
                      )}`}
                    >
                      {pkg.discountLabel}
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    {pkg.features.map((feat, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-2 text-[14px] ${
                          feat.muted
                            ? 'text-on-surface-variant'
                            : 'text-on-surface'
                        } ${pkg.featured ? 'font-medium' : ''}`}
                      >
                        <span
                          className={`material-symbols-outlined text-lg ${
                            feat.muted ? 'text-outline' : 'text-secondary'
                          } ${feat.filled ? 'icon-filled' : ''}`}
                        >
                          {feat.icon}
                        </span>
                        <span>{feat.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6">
                  <button
                    type="button"
                    onClick={() => onSelectPackage(pkg.id)}
                    className={getCtaClasses(pkg.ctaTone, isSelected)}
                  >
                    <span className="material-symbols-outlined text-lg">
                      {pkg.ctaIcon}
                    </span>
                    <span>{pkg.ctaLabel}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
