import { WHATSAPP_NUMBER } from '../data/honeyData';

interface MobileStickyBarProps {
  onOrderClick: () => void;
}

export function MobileStickyBar({ onOrderClick }: MobileStickyBarProps) {
  return (
    <div className="fixed bottom-0 left-0 w-full z-40 lg:hidden px-3 py-2.5 bg-surface-container-lowest/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(0,0,0,0.08)] flex items-center gap-2">
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
          'আমি মধু অর্ডার করতে চাই'
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 py-2.5 px-3 rounded-xl bg-secondary text-on-secondary text-[14px] font-bold flex items-center justify-center gap-1.5 shadow-md whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-lg">chat</span>
        <span>WhatsApp অর্ডার</span>
      </a>
      <button
        type="button"
        onClick={onOrderClick}
        className="flex-1 py-2.5 px-3 rounded-xl bg-primary text-on-primary text-[14px] font-bold flex items-center justify-center gap-1.5 shadow-md whitespace-nowrap cursor-pointer"
      >
        <span className="material-symbols-outlined text-lg">shopping_bag</span>
        <span>এখনই কিনুন</span>
      </button>
    </div>
  );
}
