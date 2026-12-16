import { HEALTH_BENEFITS } from '../data/honeyData';

interface BenefitsSectionProps {
  onOpenLabReport: () => void;
}

export function BenefitsSection({ onOpenLabReport }: BenefitsSectionProps) {
  return (
    <section
      id="benefits"
      className="w-full py-16 bg-surface-container-low scroll-mt-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <span className="inline-block px-3.5 py-1 rounded-full bg-primary-fixed text-primary text-[12px] font-semibold tracking-wide">
            প্রাকৃতিক সুস্থতা
          </span>
          <h2 className="text-[28px] sm:text-[36px] leading-tight font-bold text-on-surface">
            খাঁটি মধুর বিস্ময়কর স্বাস্থ্য উপকারিতা
          </h2>
          <p className="text-[16px] leading-[26px] text-on-surface-variant">
            প্রতিদিন মাত্র এক চামচ খাঁটি মধু আপনার ও আপনার পরিবারের স্বাস্থ্য রক্ষায়
            যেভাবে কাজ করে।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {HEALTH_BENEFITS.map((benefit) => (
            <div
              key={benefit.id}
              className="p-6 rounded-2xl bg-surface-container-lowest shadow-sm space-y-3"
            >
              <div
                className={`w-12 h-12 rounded-xl ${benefit.iconBg} flex items-center justify-center ${benefit.iconColor}`}
              >
                <span className="material-symbols-outlined text-2xl">
                  {benefit.icon}
                </span>
              </div>
              <h3 className="text-[20px] leading-[30px] font-bold text-on-surface">
                {benefit.title}
              </h3>
              <p className="text-[14px] leading-relaxed text-on-surface-variant">
                {benefit.description}
              </p>
            </div>
          ))}
        </div>

        {/* Provenance Micro-banner */}
        <div className="mt-12 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-primary to-primary-container text-on-primary flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg">
          <div className="space-y-1">
            <p className="text-[20px] font-bold">ল্যাব টেস্ট রিপোর্ট দেখতে চান?</p>
            <p className="text-[14px] text-on-primary/90">
              আমাদের প্রতি লটের মধু অনুমোদিত ল্যাবে ফ্রুক্টোজ, গ্লুকোজ ও সুক্রোজ অনুপাত
              টেস্ট করা হয়।
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLabReport}
            className="shrink-0 px-6 py-3 rounded-xl bg-surface-container-lowest text-primary text-[14px] font-bold shadow hover:bg-surface transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-lg">description</span>
            <span>রিপোর্ট কপি দেখতে ক্লিক করুন</span>
          </button>
        </div>
      </div>
    </section>
  );
}
