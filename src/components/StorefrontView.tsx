import { useEffect, useState } from 'react';
import { BenefitsSection } from './BenefitsSection';
import { FaqSection } from './FaqSection';
import { Footer } from './Footer';
import { HeroSection } from './HeroSection';
import { LabReportModal } from './LabReportModal';
import { MobileStickyBar } from './MobileStickyBar';
import { Navbar, NavSectionId } from './Navbar';
import { OrderFormSection } from './OrderFormSection';
import { PackagesSection } from './PackagesSection';
import { PolicyModal, RecentOrderModal } from './PolicyModal';
import { TestimonialsSection } from './TestimonialsSection';
import { WhyOurHoneySection } from './WhyOurHoneySection';
import { OrderRecord, PackageId } from '../data/honeyData';

const RECENT_ORDER_STORAGE_KEY = 'madhu_kanan_last_order';

interface StorefrontViewProps {
  onOpenAdmin: () => void;
  isAuthorizedAdmin: boolean;
}

export function StorefrontView({
  onOpenAdmin,
  isAuthorizedAdmin,
}: StorefrontViewProps) {
  const [activeSection, setActiveSection] = useState<NavSectionId>('our-honey');
  const [selectedPackageId, setSelectedPackageId] =
    useState<PackageId>('pack1kg');
  const [labReportOpen, setLabReportOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<
    'privacy' | 'terms' | 'refund' | null
  >(null);
  const [savedOrder, setSavedOrder] = useState<OrderRecord | null>(() => {
    try {
      const raw = localStorage.getItem(RECENT_ORDER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OrderRecord) : null;
    } catch {
      return null;
    }
  });
  const [recentOrderOpen, setRecentOrderOpen] = useState(false);

  const scrollToSection = (sectionId: NavSectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectPackageAndScroll = (pkgId: PackageId) => {
    setSelectedPackageId(pkgId);
    scrollToSection('order-form');
  };

  const handleOrderConfirmed = (order: OrderRecord) => {
    setSavedOrder(order);
    try {
      localStorage.setItem(RECENT_ORDER_STORAGE_KEY, JSON.stringify(order));
    } catch {
      // ignore storage failure
    }
  };

  useEffect(() => {
    const sectionIds: NavSectionId[] = [
      'our-honey',
      'packages',
      'benefits',
      'reviews',
      'order-form',
    ];

    const handleScroll = () => {
      const scrollY = window.scrollY + 180;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.offsetTop <= scrollY) {
          setActiveSection(sectionIds[i]);
          return;
        }
      }
      setActiveSection('our-honey');
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Navbar
        activeSection={activeSection}
        onNavigate={scrollToSection}
        hasSavedOrder={Boolean(savedOrder)}
        onOpenRecentOrder={() => setRecentOrderOpen(true)}
        onOpenAdmin={onOpenAdmin}
        isAuthorizedAdmin={isAuthorizedAdmin}
      />

      <main className="w-full pt-[108px] sm:pt-[112px] bg-surface flex-1">
        <div className="flex flex-col w-full">
          <HeroSection
            onOrderClick={() => scrollToSection('order-form')}
            onOpenLabReport={() => setLabReportOpen(true)}
          />
          <WhyOurHoneySection />
          <PackagesSection
            selectedPackageId={selectedPackageId}
            onSelectPackage={handleSelectPackageAndScroll}
          />
          <BenefitsSection onOpenLabReport={() => setLabReportOpen(true)} />
          <TestimonialsSection />
          <OrderFormSection
            selectedPackageId={selectedPackageId}
            onSelectPackage={setSelectedPackageId}
            onOrderConfirmed={handleOrderConfirmed}
          />
          <FaqSection />
        </div>
      </main>

      <Footer
        onOpenPolicy={setActivePolicy}
        onOpenAdmin={onOpenAdmin}
        isAuthorizedAdmin={isAuthorizedAdmin}
      />
      <MobileStickyBar onOrderClick={() => scrollToSection('order-form')} />

      {/* Show floating return shortcut only when an authorized admin is signed in */}
      {isAuthorizedAdmin && (
        <button
          type="button"
          onClick={onOpenAdmin}
          className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface text-xs font-bold shadow-lg hover:bg-primary transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">dashboard</span>
          <span>ERP Dashboard</span>
        </button>
      )}

      <LabReportModal
        open={labReportOpen}
        onClose={() => setLabReportOpen(false)}
        onOrderClick={() => scrollToSection('order-form')}
      />
      <PolicyModal
        policyId={activePolicy}
        onClose={() => setActivePolicy(null)}
      />
      <RecentOrderModal
        order={savedOrder}
        open={recentOrderOpen}
        onClose={() => setRecentOrderOpen(false)}
      />
    </div>
  );
}
