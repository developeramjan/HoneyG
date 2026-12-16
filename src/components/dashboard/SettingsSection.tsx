import { FormEvent, useEffect, useState } from 'react';
import { BusinessSettings, CourierConfig } from '../../types/erp';
import { rotateMasterPasscode } from '../../utils/masterVault';

interface SettingsSectionProps {
  settings: BusinessSettings;
  onSaveSettings: (
    next: Omit<BusinessSettings, 'id' | 'ownerUid' | 'updatedAt'>
  ) => Promise<void>;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
}

export function SettingsSection({
  settings,
  onSaveSettings,
  onSeedSampleData,
  seeding,
}: SettingsSectionProps) {
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [address, setAddress] = useState(settings.address);
  const [invoicePrefix, setInvoicePrefix] = useState(settings.invoicePrefix);
  const [defaultDeliveryInside, setDefaultDeliveryInside] = useState(
    settings.defaultDeliveryInside
  );
  const [defaultDeliveryOutside, setDefaultDeliveryOutside] = useState(
    settings.defaultDeliveryOutside
  );
  const [deductStockOnStatus, setDeductStockOnStatus] = useState<
    'Order Confirmed' | 'Processing'
  >(settings.deductStockOnStatus);
  const [couriers, setCouriers] = useState<CourierConfig[]>(settings.couriers);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Master password rotation state
  const [currentMaster, setCurrentMaster] = useState('');
  const [nextMaster, setNextMaster] = useState('');
  const [confirmMaster, setConfirmMaster] = useState('');
  const [masterUpdating, setMasterUpdating] = useState(false);
  const [masterStatus, setMasterStatus] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setBusinessName(settings.businessName);
    setTagline(settings.tagline);
    setPhone(settings.phone);
    setEmail(settings.email);
    setAddress(settings.address);
    setInvoicePrefix(settings.invoicePrefix);
    setDefaultDeliveryInside(settings.defaultDeliveryInside);
    setDefaultDeliveryOutside(settings.defaultDeliveryOutside);
    setDeductStockOnStatus(settings.deductStockOnStatus);
    setCouriers(settings.couriers);
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveSettings({
        businessName,
        tagline,
        phone,
        email,
        address,
        invoicePrefix,
        defaultDeliveryInside,
        defaultDeliveryOutside,
        deductStockOnStatus,
        couriers: couriers.filter((c) => c.name.trim().length > 0),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch {
      // Cancelled or failed (handled via DashboardApp toast / modal)
    } finally {
      setSaving(false);
    }
  };

  const handleMasterRotate = async (e: FormEvent) => {
    e.preventDefault();
    setMasterStatus(null);

    if (!currentMaster.trim() || !nextMaster.trim()) {
      setMasterStatus({
        kind: 'error',
        text: 'বর্তমান এবং নতুন মাস্টার পাসওয়ার্ড লিখুন।',
      });
      return;
    }

    if (nextMaster.trim() !== confirmMaster.trim()) {
      setMasterStatus({
        kind: 'error',
        text: 'নতুন মাস্টার পাসওয়ার্ড দুটি মিলছে না।',
      });
      return;
    }

    setMasterUpdating(true);
    try {
      const result = await rotateMasterPasscode(currentMaster, nextMaster);
      setCurrentMaster('');
      setNextMaster('');
      setConfirmMaster('');
      if (result.ok) {
        setMasterStatus({
          kind: 'success',
          text: 'নতুন মাস্টার পাসওয়ার্ড এনক্রিপ্টেড অবস্থায় আপডেট হয়েছে।',
        });
      } else {
        setMasterStatus({
          kind: 'error',
          text: result.error ?? 'আপডেট ব্যর্থ হয়েছে।',
        });
      }
    } finally {
      setMasterUpdating(false);
    }
  };

  const updateCourier = (idx: number, patch: Partial<CourierConfig>) => {
    setCouriers((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, ...patch } : c))
    );
  };

  const addCourier = () => {
    if (couriers.length >= 20) return;
    setCouriers((prev) => [
      ...prev,
      { name: '', trackingUrlTemplate: 'https://example.com/track/{trackingId}', defaultCharge: 80 },
    ]);
  };

  const removeCourier = (idx: number) => {
    setCouriers((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="max-w-4xl space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/40 pb-4">
          <div>
            <h2 className="text-base font-bold text-on-surface">
              Business Profile & Operational Rules
            </h2>
            <p className="text-xs text-on-surface-variant">
              Used on printed invoices, default order pricing, and automated inventory deduction
            </p>
          </div>
          {savedNotice && (
            <span className="text-xs font-bold text-secondary flex items-center gap-1">
              <span className="material-symbols-outlined icon-filled text-base">
                check_circle
              </span>
              Settings saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Business Name *</label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Business Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Helpline Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Support Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Warehouse / Office Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-outline-variant/40">
          <div>
            <label className="block text-xs font-semibold mb-1">Invoice Prefix</label>
            <input
              type="text"
              maxLength={12}
              value={invoicePrefix}
              onChange={(e) => setInvoicePrefix(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Inside Dhaka Delivery (৳)
            </label>
            <input
              type="number"
              min={0}
              value={defaultDeliveryInside}
              onChange={(e) =>
                setDefaultDeliveryInside(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Outside Dhaka Delivery (৳)
            </label>
            <input
              type="number"
              min={0}
              value={defaultDeliveryOutside}
              onChange={(e) =>
                setDefaultDeliveryOutside(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Auto-Deduct Stock On
            </label>
            <select
              value={deductStockOnStatus}
              onChange={(e) =>
                setDeductStockOnStatus(
                  e.target.value as 'Order Confirmed' | 'Processing'
                )
              }
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-semibold"
            >
              <option value="Order Confirmed">Order Confirmed</option>
              <option value="Processing">Processing</option>
            </select>
          </div>
        </div>

        {/* Courier Partners & Tracking Templates */}
        <div className="space-y-3 pt-2 border-t border-outline-variant/40">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-on-surface">
                Courier Companies & Tracking URLs
              </h3>
              <p className="text-xs text-on-surface-variant">
                Use {'{trackingId}'} placeholder to make tracking numbers clickable
              </p>
            </div>
            <button
              type="button"
              onClick={addCourier}
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">add_circle</span>
              Add Courier
            </button>
          </div>

          <div className="space-y-2">
            {couriers.map((c, i) => (
              <div
                key={i}
                className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-surface-container-low"
              >
                <input
                  type="text"
                  value={c.name}
                  onChange={(e) => updateCourier(i, { name: e.target.value })}
                  placeholder="Courier Name"
                  className="col-span-12 sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={c.trackingUrlTemplate}
                  onChange={(e) =>
                    updateCourier(i, { trackingUrlTemplate: e.target.value })
                  }
                  placeholder="https://.../track/{trackingId}"
                  className="col-span-9 sm:col-span-6 px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-xs font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={c.defaultCharge}
                  onChange={(e) =>
                    updateCourier(i, {
                      defaultCharge: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  aria-label="Default courier charge"
                  className="col-span-2 sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-xs tabular-nums"
                />
                <div className="col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() => removeCourier(i)}
                    className="p-1 rounded-lg text-on-surface-variant hover:text-error cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-bold hover:bg-primary-container disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Database Starter Data Utility */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-on-surface">
            Populate Sample Business Data
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Creates realistic Madhu Kanan products, customers, orders across all workflow stages,
            payments, and expenses directly in your database for testing.
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={onSeedSampleData}
          className="px-4 py-2.5 rounded-xl bg-secondary text-on-secondary text-xs font-bold hover:bg-on-secondary-container disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          {seeding ? 'Seeding Database...' : 'Load Sample Business Data'}
        </button>
      </div>

      {/* Master Password Rotation Card */}
      <form
        onSubmit={handleMasterRotate}
        className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-xl">encrypted</span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-on-surface">
              মাস্টার পাসওয়ার্ড সিকিউরিটি (Edit Protection)
            </h3>
            <p className="text-xs text-on-surface-variant mt-0.5">
              ERP-তে যেকোনো তথ্য তৈরি, পরিবর্তন বা ডিলিট করার সময় প্রতিবার মাস্টার পাসওয়ার্ড চাওয়া হয়।
              এখান থেকে চাইলে আপনার মাস্টার পাসওয়ার্ড পরিবর্তন করতে পারবেন (সল্টেড PBKDF2-SHA256 এনক্রিপ্টেড)।
            </p>
          </div>
        </div>

        {masterStatus && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              masterStatus.kind === 'success'
                ? 'bg-secondary-fixed text-on-secondary-fixed'
                : 'bg-error-container text-on-error-container'
            }`}
          >
            <span className="material-symbols-outlined text-base">
              {masterStatus.kind === 'success' ? 'check_circle' : 'error'}
            </span>
            <span>{masterStatus.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              বর্তমান মাস্টার পাসওয়ার্ড
            </label>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={currentMaster}
              onChange={(e) => setCurrentMaster(e.target.value)}
              placeholder="••••••"
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              নতুন মাস্টার পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
            </label>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              value={nextMaster}
              onChange={(e) => setNextMaster(e.target.value)}
              placeholder="নতুন পাসওয়ার্ড"
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              নতুন পাসওয়ার্ড নিশ্চিত করুন
            </label>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              value={confirmMaster}
              onChange={(e) => setConfirmMaster(e.target.value)}
              placeholder="পুনরায় লিখুন"
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={masterUpdating}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container disabled:opacity-60 cursor-pointer"
          >
            {masterUpdating ? 'আপডেট হচ্ছে...' : 'মাস্টার পাসওয়ার্ড আপডেট করুন'}
          </button>
        </div>
      </form>

      {/* WordPress Theme Export (.zip) */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-lg">
              folder_zip
            </span>
            WordPress Theme Package (.zip)
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Download the complete installable WordPress theme (Storefront + Admin ERP + MySQL tables + REST API).
            Upload via Appearance → Themes → Add New → Upload Theme.
          </p>
        </div>
        <a
          href="./madhu-kanan-erp-theme.zip"
          download="madhu-kanan-erp-theme.zip"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-base">download</span>
          <span>Download WP Theme (.zip)</span>
        </a>
      </div>
    </div>
  );
}
