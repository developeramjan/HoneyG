import { useState } from 'react';
import { FAQ_ITEMS } from '../data/honeyData';

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section className="w-full py-16 bg-surface-container-low/50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2 mb-8">
          <h3 className="text-[24px] sm:text-[26px] leading-tight font-bold text-on-surface">
            সাধারণ জিজ্ঞাসা (FAQ)
          </h3>
          <p className="text-[14px] text-on-surface-variant">
            মধু কেনার আগে গ্রাহকদের সচরাচর কিছু প্রশ্ন ও উত্তর
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-surface-container-lowest shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left font-bold text-[16px] text-on-surface hover:text-primary transition-colors cursor-pointer"
                >
                  <span>{item.question}</span>
                  <span
                    className={`material-symbols-outlined text-primary transition-transform duration-200 shrink-0 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  >
                    expand_more
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-[14px] text-on-surface-variant leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
