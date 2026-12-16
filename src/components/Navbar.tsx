import { useState } from 'react';
import {
  HELPLINE_PRIMARY,
  LOCAL_BRAND_LOGO_URL,
  STITCH_BRAND_LOGO_URL,
  WHATSAPP_NUMBER,
} from '../data/honeyData';

export type NavSectionId =
  | 'our-honey'
  | 'benefits'
  | 'packages'
  | 'reviews'
  | 'order-form';

interface NavbarProps {
  activeSection: NavSectionId;
  onNavigate: (sectionId: NavSectionId) => void;
  hasSavedOrder?: boolean;
  onOpenRecentOrder?: () => void;
  onOpenAdmin?: () => void;
  isAuthorizedAdmin?: boolean;
}

const NAV_ITEMS: { id: NavSectionId; label: string }[] = [
  { id: 'our-honey', label: 'আমাদের মধু' },
  { id: 'benefits', label: 'গুণাগুণ ও উপকারিতা' },
  { id: 'packages', label: 'প্যাকেজ ও অফার' },
  { id: 'reviews', label: 'গ্রাহক মতামত' },
  { id: 'order-form', label: 'অর্ডার করুন' },
];

export function Navbar({
  activeSection,
  onNavigate,
  hasSavedOrder,
  onOpenRecentOrder,
  onOpenAdmin,
  isAuthorizedAdmin,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoSrc, setLogoSrc] = useState(STITCH_BRAND_LOGO_URL);

  const handleLinkClick = (id: NavSectionId) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  return (
    <div className="fixed top-0 left-0 w-full z-50">
      {/* Slim Top Announcement Bar */}
      <aside className="w-full bg-secondary text-on-secondary px-4 py-1.5 text-center text-[12px] leading-4 shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-medium tracking-wide">
          <span>🚚 সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা</span>
          <span className="hidden md:inline text-secondary-fixed/50">|</span>
          <span className="hidden sm:inline">৩ দিনের মধ্যে নিশ্চিত ডেলিভারি</span>
          <span className="hidden md:inline text-secondary-fixed/50">|</span>
          <a
            href={`tel:${HELPLINE_PRIMARY.replace(/-/g, '')}`}
            className="flex items-center gap-1 font-semibold text-secondary-fixed hover:underline whitespace-nowrap"
          >
            হেল্পলাইন: {HELPLINE_PRIMARY}
          </a>
          {onOpenAdmin && (
            <>
              <span className="text-secondary-fixed/50">|</span>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1 font-semibold text-on-secondary/90 hover:text-white hover:underline whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">
                  {isAuthorizedAdmin ? 'dashboard' : 'admin_panel_settings'}
                </span>
                <span>{isAuthorizedAdmin ? 'ERP প্যানেল' : 'Admin Login'}</span>
              </button>
            </>
          )}
          <span className="text-secondary-fixed/50">|</span>
          <a
            href="./madhu-kanan-erp-theme.zip"
            download="madhu-kanan-erp-theme.zip"
            onClick={async (e) => {
              e.preventDefault();
              try {
                const res = await fetch('./madhu-kanan-erp-theme.zip');
                if (!res.ok) throw new Error('Download failed');
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = 'madhu-kanan-erp-theme.zip';
                document.body.appendChild(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 5000);
              } catch {
                window.location.href = './madhu-kanan-erp-theme.zip';
              }
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 font-bold text-white whitespace-nowrap transition-colors"
          >
            <span className="material-symbols-outlined text-[14px]">download</span>
            <span>WP Theme (.zip)</span>
          </a>
        </div>
      </aside>

      {/* Main Header */}
      <header className="w-full bg-surface-container-lowest/95 backdrop-blur-xl shadow-[0_4px_20px_rgba(41,37,36,0.05)]">
        <div className="h-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-4">
          {/* Brand */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
          >
            <img
              src={logoSrc}
              alt="মধু কানন লোগো"
              referrerPolicy="no-referrer"
              onError={() => {
                if (logoSrc !== LOCAL_BRAND_LOGO_URL) {
                  setLogoSrc(LOCAL_BRAND_LOGO_URL);
                }
              }}
              className="w-10 h-10 rounded-full object-cover shadow-[0_2px_8px_rgba(141,75,0,0.18)]"
            />
            <div className="flex flex-col">
              <span className="text-[22px] sm:text-[26px] leading-tight text-primary font-bold whitespace-nowrap">
                মধু কানন
              </span>
              <span className="text-[11px] sm:text-[12px] leading-4 text-on-surface-variant font-medium whitespace-nowrap">
                খাঁটি ও প্রাকৃতিক মধুর বিশ্বস্ত ঠিকানা
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav
            aria-label="প্রধান মেনু"
            className="hidden xl:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3 py-2 text-[15px] leading-6 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-primary-container text-on-primary-container font-semibold'
                      : 'text-on-surface-variant font-semibold hover:text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {hasSavedOrder && onOpenRecentOrder && (
              <button
                type="button"
                onClick={onOpenRecentOrder}
                className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-high text-on-surface text-[13px] font-semibold hover:bg-primary-fixed hover:text-primary transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">receipt_long</span>
                <span>শেষ অর্ডার</span>
              </button>
            )}
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                'আমি সুন্দরবনের খাঁটি মধু সম্পর্কে জানতে চাই'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-secondary text-on-secondary text-[14px] font-medium hover:bg-on-secondary-container transition-all shadow-[0_2px_10px_rgba(0,109,48,0.15)] whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-base">call</span>
              <span>হোয়াটসঅ্যাপ</span>
            </a>
            <button
              type="button"
              onClick={() => handleLinkClick('order-form')}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-[15px] font-semibold hover:bg-primary-container hover:text-on-primary-container transition-all shadow-[0_4px_14px_rgba(141,75,0,0.22)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">shopping_bag</span>
              <span>অর্ডার করুন</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="মেনু খুলুন"
              aria-expanded={mobileMenuOpen}
              className="xl:hidden p-2 rounded-lg text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-2xl">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-outline-variant/30 bg-surface-container-lowest px-4 py-3 shadow-lg">
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleLinkClick(item.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg text-[15px] font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-primary-container text-on-primary-container'
                        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              {hasSavedOrder && onOpenRecentOrder && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenRecentOrder();
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg text-[15px] font-semibold text-primary bg-primary-fixed/40 hover:bg-primary-fixed transition-colors flex items-center gap-2 cursor-pointer mt-1"
                >
                  <span className="material-symbols-outlined text-lg">receipt_long</span>
                  <span>আপনার শেষ অর্ডার রসিদ দেখুন</span>
                </button>
              )}
              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAdmin();
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-lg text-[14px] font-semibold text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors flex items-center gap-2 cursor-pointer border-t border-outline-variant/30 mt-1 pt-3"
                >
                  <span className="material-symbols-outlined text-lg">
                    {isAuthorizedAdmin ? 'dashboard' : 'admin_panel_settings'}
                  </span>
                  <span>
                    {isAuthorizedAdmin ? 'ERP অ্যাডমিন ড্যাশবোর্ড' : 'Admin Login (ERP)'}
                  </span>
                </button>
              )}
            </nav>
          </div>
        )}
      </header>
    </div>
  );
}
