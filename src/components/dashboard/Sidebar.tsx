import { User } from 'firebase/auth';
import { LOCAL_BRAND_LOGO_URL } from '../../data/honeyData';
import { DashboardSection } from '../../types/erp';

interface SidebarProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  businessName: string;
  user: User;
  onSignOut: () => void;
  onOpenStorefront: () => void;
  pendingCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: DashboardSection;
  label: string;
  icon: string;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'orders', label: 'Orders', icon: 'shopping_bag' },
  { id: 'payments', label: 'Payments', icon: 'payments' },
  { id: 'courier', label: 'Courier', icon: 'local_shipping' },
  { id: 'products', label: 'Products', icon: 'inventory_2' },
  { id: 'customers', label: 'Customers', icon: 'group' },
  { id: 'expenses', label: 'Expenses', icon: 'receipt_long' },
  { id: 'finance', label: 'Finance', icon: 'account_balance' },
  { id: 'reports', label: 'Reports', icon: 'bar_chart' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  businessName,
  user,
  onSignOut,
  onOpenStorefront,
  pendingCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: DashboardSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-surface-container-lowest border-r border-outline-variant/50 w-64">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-outline-variant/40 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={LOCAL_BRAND_LOGO_URL}
            alt="Brand Logo"
            className="w-9 h-9 rounded-full object-cover shrink-0 border border-outline-variant/60"
          />
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-primary truncate leading-tight">
              {businessName}
            </p>
            <p className="text-[11px] text-on-surface-variant truncate">
              Order & Finance Admin
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
        >
          <span className="material-symbols-outlined text-xl">close</span>
        </button>
      </div>

      {/* Navigation List */}
      <nav aria-label="Dashboard sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    isActive ? 'icon-filled' : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'orders' && pendingCount > 0 && (
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-on-primary'
                      : 'bg-primary-fixed text-primary'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Storefront Switch & Profile */}
      <div className="p-3 border-t border-outline-variant/40 space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenStorefront();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-secondary/10 text-secondary text-xs font-bold hover:bg-secondary/15 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-base">storefront</span>
          <span>Storefront View</span>
        </button>

        <a
          href="./madhu-kanan-erp-theme.zip"
          download="madhu-kanan-erp-theme.zip"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15 transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-base">folder_zip</span>
          <span>WP Theme (.zip)</span>
        </a>

        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-surface-container-low">
          <div className="min-w-0">
            <p className="text-xs font-bold text-on-surface truncate">
              {user.displayName || 'Admin User'}
            </p>
            <p className="text-[11px] text-on-surface-variant truncate">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50 transition-colors shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-on-background/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
