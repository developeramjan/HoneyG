import { PURITY_FEATURES } from '../data/honeyData';

export function WhyOurHoneySection() {
  return (
    <section
      id="our-honey"
      className="w-full py-16 bg-surface-container-lowest scroll-mt-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <span className="inline-block px-3.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-[12px] font-semibold tracking-wide">
            আমাদের স্বাতন্ত্র্য
          </span>
          <h2 className="text-[28px] sm:text-[36px] leading-tight font-bold text-on-surface">
            আমাদের মধু কেন অন্যদের চেয়ে আলাদা ও সেরা?
          </h2>
          <p className="text-[16px] leading-[26px] text-on-surface-variant">
            বাজারের প্রক্রিয়াজাত চিনির সিরাপ মেশানো মধুর ভিড়ে আমরা দিচ্ছি সুন্দরবনের
            খাঁটি প্রকৃতির অকৃত্রিম উপহার।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PURITY_FEATURES.map((feature) => (
            <div
              key={feature.id}
              className="p-6 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-all group"
            >
              <div
                className={`w-14 h-14 rounded-2xl ${feature.iconBg} ${feature.iconColor} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}
              >
                <span className="material-symbols-outlined icon-filled text-3xl">
                  {feature.icon}
                </span>
              </div>
              <h3 className="text-[20px] leading-[30px] font-bold text-on-surface mb-2">
                {feature.title}
              </h3>
              <p className="text-[14px] leading-relaxed text-on-surface-variant">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
