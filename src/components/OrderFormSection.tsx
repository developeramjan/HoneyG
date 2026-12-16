import { FormEvent, useMemo, useState } from 'react';
import {
  DeliveryLocation,
  HONEY_PACKAGES,
  MFS_ACCOUNTS,
  OrderRecord,
  PackageId,
  PaymentMethod,
  WHATSAPP_NUMBER,
  formatBanglaCurrency,
  toBanglaDigits,
} from '../data/honeyData';
import { createStorefrontOrder } from '../services/erpService';

interface OrderFormSectionProps {
  selectedPackageId: PackageId;
  onSelectPackage: (id: PackageId) => void;
  onOrderConfirmed: (order: OrderRecord) => void;
}

export function OrderFormSection({
  selectedPackageId,
  onSelectPackage,
  onOrderConfirmed,
}: OrderFormSectionProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [deliveryLocation, setDeliveryLocation] =
    useState<DeliveryLocation>('inside');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [paymentSenderPhone, setPaymentSenderPhone] = useState('');
  const [paymentTrxId, setPaymentTrxId] = useState('');
  const [paymentSubmittedAmount, setPaymentSubmittedAmount] = useState<string>('');
  const [copiedMfsNumber, setCopiedMfsNumber] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    phone?: string;
    address?: string;
    senderPhone?: string;
    trxId?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    null
  );

  const selectedPkg = useMemo(
    () =>
      HONEY_PACKAGES.find((p) => p.id === selectedPackageId) ??
      HONEY_PACKAGES[1],
    [selectedPackageId]
  );

  const productSubtotal = selectedPkg.price * quantity;
  const totalWeightGrams = selectedPkg.weightGrams * quantity;
  const isFreeDelivery = selectedPkg.freeDelivery || totalWeightGrams >= 1000;
  const deliveryFee = isFreeDelivery
    ? 0
    : deliveryLocation === 'outside'
      ? 120
      : 60;
  const grandTotal = productSubtotal + deliveryFee;

  const isMfsPayment =
    paymentMethod === 'bkash' ||
    paymentMethod === 'nagad' ||
    paymentMethod === 'rocket';
  const activeMfs = isMfsPayment ? MFS_ACCOUNTS[paymentMethod] : null;

  const handleCopyMfsNumber = async () => {
    if (!activeMfs) return;
    try {
      await navigator.clipboard.writeText(activeMfs.number.replace(/[\s-]/g, ''));
      setCopiedMfsNumber(true);
      setTimeout(() => setCopiedMfsNumber(false), 2000);
    } catch {
      setCopiedMfsNumber(false);
    }
  };

  const validateForm = (): boolean => {
    const nextErrors: {
      name?: string;
      phone?: string;
      address?: string;
      senderPhone?: string;
      trxId?: string;
    } = {};
    const trimmedName = customerName.trim();
    const cleanedPhone = customerPhone.replace(/[\s-]/g, '');
    const trimmedAddress = customerAddress.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = 'অনুগ্রহ করে আপনার পুরো নাম লিখুন।';
    }
    if (!/^01[3-9]\d{8}$/.test(cleanedPhone)) {
      nextErrors.phone =
        'সঠিক ১১ ডিজিটের বাংলাদেশী মোবাইল নাম্বার দিন (যেমন: 017XXXXXXXX)।';
    }
    if (trimmedAddress.length < 8) {
      nextErrors.address =
        'অনুগ্রহ করে বাসা/রোড, থানা ও জেলা সহ পূর্ণ ঠিকানা লিখুন।';
    }
    if (isMfsPayment) {
      const cleanedSender = paymentSenderPhone.replace(/[\s-]/g, '');
      const cleanedTrx = paymentTrxId.trim().toUpperCase();
      if (!/^01[3-9]\d{8,9}$/.test(cleanedSender)) {
        nextErrors.senderPhone =
          'যে নাম্বার থেকে টাকা পাঠিয়েছেন সেটি সঠিকভাবে লিখুন।';
      }
      if (cleanedTrx.length < 6) {
        nextErrors.trxId = 'সঠিক Transaction ID (কমপক্ষে ৬ অক্ষর) লিখুন।';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    setSubmitError(null);
    const cleanedPhone = customerPhone.replace(/[\s-]/g, '');
    const cleanedSender = paymentSenderPhone.replace(/[\s-]/g, '');
    const cleanedTrx = paymentTrxId.trim().toUpperCase();
    const parsedSubmitted = Number(paymentSubmittedAmount) || grandTotal;

    try {
      const { invoiceNumber } = await createStorefrontOrder({
        packageId: selectedPkg.id,
        packageName: selectedPkg.summaryName,
        quantity,
        unitPrice: selectedPkg.price,
        deliveryLocation,
        deliveryFee,
        paymentMethod,
        paymentSenderPhone: isMfsPayment ? cleanedSender : undefined,
        paymentTrxId: isMfsPayment ? cleanedTrx : undefined,
        paymentSubmittedAmount: isMfsPayment ? parsedSubmitted : undefined,
        customerName: customerName.trim(),
        customerPhone: cleanedPhone,
        customerAddress: customerAddress.trim(),
      });

      const order: OrderRecord = {
        orderId: invoiceNumber,
        createdAt: new Date().toLocaleString('bn-BD', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        packageId: selectedPkg.id,
        packageName: selectedPkg.summaryName,
        quantity,
        unitPrice: selectedPkg.price,
        deliveryLocation,
        deliveryFee,
        totalAmount: grandTotal,
        paymentMethod,
        paymentSenderPhone: isMfsPayment ? cleanedSender : undefined,
        paymentTrxId: isMfsPayment ? cleanedTrx : undefined,
        paymentSubmittedAmount: isMfsPayment ? parsedSubmitted : undefined,
        customerName: customerName.trim(),
        customerPhone: cleanedPhone,
        customerAddress: customerAddress.trim(),
      };
      setConfirmedOrder(order);
      onOrderConfirmed(order);
    } catch {
      setSubmitError(
        'অর্ডারটি সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetOrder = () => {
    setConfirmedOrder(null);
    setSubmitError(null);
    setQuantity(1);
    setPaymentSenderPhone('');
    setPaymentTrxId('');
    setPaymentSubmittedAmount('');
    setErrors({});
  };

  return (
    <section
      id="order-form"
      className="w-full py-16 bg-surface-container-lowest scroll-mt-28"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="text-center space-y-3 mb-10">
          <span className="inline-block px-3.5 py-1 rounded-full bg-primary text-on-primary text-[12px] font-semibold tracking-wide">
            সহজ অর্ডার ফর্ম
          </span>
          <h2 className="text-[28px] sm:text-[36px] leading-tight font-bold text-on-surface">
            মাত্র ৩০ সেকেন্ডে অর্ডার করুন
          </h2>
          <p className="text-[16px] leading-[26px] text-on-surface-variant">
            অগ্রিম ১ টাকাও দিতে হবে না। পণ্য হাতে পেয়ে যাচাই করে মূল্য পরিশোধ
            করুন।
          </p>
        </div>

        <div className="p-6 sm:p-10 rounded-3xl bg-surface-container-low shadow-xl">
          {!confirmedOrder ? (
            <form className="space-y-8" onSubmit={handleSubmit} noValidate>
              {/* Step 1: Package Selector */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="text-[16px] font-bold text-on-surface flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center text-[12px] font-semibold">
                      ১
                    </span>
                    <span>প্যাকেজ নির্বাচন করুন:</span>
                  </label>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-2 bg-surface-container-lowest px-3 py-1.5 rounded-xl shadow-sm">
                    <span className="text-[13px] font-semibold text-on-surface-variant">
                      পরিমাণ (জার):
                    </span>
                    <button
                      type="button"
                      aria-label="পরিমাণ কমান"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="w-7 h-7 rounded-lg bg-surface-container-high text-on-surface font-bold flex items-center justify-center hover:bg-primary hover:text-on-primary disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-7 text-center font-bold text-primary tabular-nums">
                      {toBanglaDigits(quantity)}
                    </span>
                    <button
                      type="button"
                      aria-label="পরিমাণ বাড়ান"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="w-7 h-7 rounded-lg bg-surface-container-high text-on-surface font-bold flex items-center justify-center hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {HONEY_PACKAGES.map((pkg) => {
                    const checked = selectedPackageId === pkg.id;
                    return (
                      <label
                        key={pkg.id}
                        className={`relative flex flex-col p-4 rounded-xl cursor-pointer transition-all shadow-sm ${
                          checked
                            ? 'bg-surface-container-lowest ring-2 ring-primary'
                            : 'bg-surface-container-lowest hover:bg-surface-bright'
                        }`}
                      >
                        <input
                          type="radio"
                          name="honeyPackage"
                          value={pkg.id}
                          checked={checked}
                          onChange={() => onSelectPackage(pkg.id)}
                          className="sr-only"
                        />
                        <div
                          className={`text-[14px] font-bold mb-1 flex items-center justify-between gap-2 ${
                            checked ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          <span>{pkg.shortLabel}</span>
                          <span
                            className={`w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-primary ring-2 ring-primary/25'
                                : 'bg-surface-container-high'
                            }`}
                          >
                            {checked && (
                              <span className="w-1.5 h-1.5 rounded-full bg-on-primary" />
                            )}
                          </span>
                        </div>
                        <div className="text-[14px] text-on-surface-variant">
                          মূল্য:{' '}
                          <span className="font-bold text-primary tabular-nums">
                            {formatBanglaCurrency(pkg.price)}
                          </span>
                        </div>
                        <div
                          className={`text-[12px] font-bold mt-1 ${
                            pkg.freeDelivery ? 'text-secondary' : 'text-outline font-medium'
                          }`}
                        >
                          {pkg.shortNote}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Customer Details */}
              <div className="space-y-4">
                <label className="text-[16px] font-bold text-on-surface flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center text-[12px] font-semibold">
                    ২
                  </span>
                  <span>আপনার যোগাযোগের তথ্য দিন:</span>
                </label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="custName"
                      className="block text-[14px] font-semibold text-on-surface"
                    >
                      আপনার পুরো নাম *
                    </label>
                    <input
                      id="custName"
                      type="text"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (errors.name) {
                          setErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder="উদা: মোহাম্মদ আব্দুল্লাহ"
                      required
                      className={`w-full px-4 py-3 rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-outline/70 focus:outline-none focus:ring-2 shadow-sm text-[16px] ${
                        errors.name
                          ? 'ring-2 ring-error focus:ring-error'
                          : 'focus:ring-primary'
                      }`}
                    />
                    {errors.name && (
                      <p className="text-[12px] font-medium text-error">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="custPhone"
                      className="block text-[14px] font-semibold text-on-surface"
                    >
                      মোবাইল নাম্বার * (১১ ডিজিট)
                    </label>
                    <input
                      id="custPhone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (errors.phone) {
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }
                      }}
                      placeholder="উদা: 017XXXXXXXX"
                      required
                      className={`w-full px-4 py-3 rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-outline/70 focus:outline-none focus:ring-2 shadow-sm text-[16px] tabular-nums ${
                        errors.phone
                          ? 'ring-2 ring-error focus:ring-error'
                          : 'focus:ring-primary'
                      }`}
                    />
                    {errors.phone && (
                      <p className="text-[12px] font-medium text-error">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="custAddress"
                    className="block text-[14px] font-semibold text-on-surface"
                  >
                    পূর্ণ ঠিকানা * (জেলা, থানা ও এলাকার নাম সহ)
                  </label>
                  <textarea
                    id="custAddress"
                    rows={2}
                    value={customerAddress}
                    onChange={(e) => {
                      setCustomerAddress(e.target.value);
                      if (errors.address) {
                        setErrors((prev) => ({ ...prev, address: undefined }));
                      }
                    }}
                    placeholder="উদা: বাড়ি নং ১২, রোড নং ৫, ব্লক ডি, মিরপুর-২, ঢাকা"
                    required
                    className={`w-full px-4 py-3 rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-outline/70 focus:outline-none focus:ring-2 shadow-sm text-[16px] ${
                      errors.address
                        ? 'ring-2 ring-error focus:ring-error'
                        : 'focus:ring-primary'
                    }`}
                  />
                  {errors.address && (
                    <p className="text-[12px] font-medium text-error">
                      {errors.address}
                    </p>
                  )}
                </div>

                {/* Delivery Location */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-lowest cursor-pointer shadow-sm transition-all ${
                      deliveryLocation === 'inside'
                        ? 'ring-2 ring-primary/50'
                        : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryLocation"
                      value="inside"
                      checked={deliveryLocation === 'inside'}
                      onChange={() => setDeliveryLocation('inside')}
                      className="accent-primary w-4 h-4"
                    />
                    <span className="text-[14px] font-medium text-on-surface">
                      ঢাকার ভিতরে ({isFreeDelivery ? 'ফ্রি' : '৬০ ৳'})
                    </span>
                  </label>

                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-lowest cursor-pointer shadow-sm transition-all ${
                      deliveryLocation === 'outside'
                        ? 'ring-2 ring-primary/50'
                        : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryLocation"
                      value="outside"
                      checked={deliveryLocation === 'outside'}
                      onChange={() => setDeliveryLocation('outside')}
                      className="accent-primary w-4 h-4"
                    />
                    <span className="text-[14px] font-medium text-on-surface">
                      ঢাকার বাইরে ({isFreeDelivery ? 'ফ্রি' : '১২০ ৳'})
                    </span>
                  </label>
                </div>
              </div>

              {/* Step 3: Payment Method */}
              <div className="space-y-3">
                <label className="text-[16px] font-bold text-on-surface flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center text-[12px] font-semibold">
                    ৩
                  </span>
                  <span>পেমেন্ট পদ্ধতি:</span>
                </label>

                <div className="space-y-2.5">
                  <label
                    className={`p-4 rounded-xl flex items-center gap-3 cursor-pointer transition-all ${
                      paymentMethod === 'cod'
                        ? 'bg-secondary/10 ring-2 ring-secondary/40'
                        : 'bg-surface-container-lowest'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="accent-secondary w-4 h-4 shrink-0"
                    />
                    <span className="material-symbols-outlined icon-filled text-secondary text-2xl">
                      payments
                    </span>
                    <div>
                      <p className="text-[14px] font-bold text-secondary">
                        ক্যাশ অন ডেলিভারি (Cash on Delivery)
                      </p>
                      <p className="text-[12px] text-on-surface-variant">
                        পণ্য ডেলিভারিম্যান থেকে বুঝে নিয়ে সম্পূর্ণ মূল্য পরিশোধ করবেন।
                      </p>
                    </div>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['bkash', 'nagad', 'rocket'] as const).map((prov) => {
                      const info = MFS_ACCOUNTS[prov];
                      const selected = paymentMethod === prov;
                      return (
                        <label
                          key={prov}
                          className={`p-3 rounded-xl flex items-center gap-2.5 cursor-pointer transition-all bg-surface-container-lowest border-2 ${
                            selected
                              ? 'shadow-sm'
                              : 'border-transparent hover:bg-surface-bright'
                          }`}
                          style={
                            selected
                              ? { borderColor: info.color }
                              : undefined
                          }
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={prov}
                            checked={selected}
                            onChange={() => {
                              setPaymentMethod(prov);
                              if (!paymentSubmittedAmount) {
                                setPaymentSubmittedAmount(String(grandTotal));
                              }
                            }}
                            className="w-4 h-4 shrink-0"
                            style={{ accentColor: info.color }}
                          />
                          <span
                            className="w-7 h-7 rounded-lg text-white text-[12px] font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: info.color }}
                          >
                            {info.shortCode}
                          </span>
                          <div className="min-w-0">
                            <span
                              className="block text-[13px] font-bold truncate"
                              style={{ color: info.color }}
                            >
                              {info.label}
                            </span>
                            <span className="block text-[11px] text-on-surface-variant truncate">
                              সেন্ড মানি / পেমেন্ট
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  {/* Interactive Mobile Banking Payment Panel */}
                  {activeMfs && (
                    <div
                      className="mt-2 p-5 rounded-2xl bg-surface-container-lowest border-2 shadow-sm space-y-4"
                      style={{ borderColor: activeMfs.color }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-outline-variant/60">
                        <div>
                          <p
                            className="text-[15px] font-bold"
                            style={{ color: activeMfs.color }}
                          >
                            {activeMfs.label} পেমেন্ট নির্দেশনা
                          </p>
                          <p className="text-[12px] font-semibold text-on-surface-variant">
                            অ্যাকাউন্ট ধরন: {activeMfs.accountType}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="block text-[11px] text-on-surface-variant">
                            প্রদেয় মোট পরিমাণ
                          </span>
                          <span className="text-[19px] font-bold text-primary tabular-nums">
                            {formatBanglaCurrency(grandTotal)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-container-low">
                        <div>
                          <span className="block text-[12px] text-on-surface-variant">
                            {activeMfs.label} নাম্বার:
                          </span>
                          <span
                            className="text-[20px] font-bold tabular-nums tracking-wide"
                            style={{ color: activeMfs.color }}
                          >
                            {activeMfs.number}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyMfsNumber}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/60 text-[12px] font-bold text-on-surface hover:bg-primary-fixed hover:text-primary transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">
                            {copiedMfsNumber ? 'check' : 'content_copy'}
                          </span>
                          <span>
                            {copiedMfsNumber ? 'কপি হয়েছে ✓' : 'নাম্বার কপি করুন'}
                          </span>
                        </button>
                      </div>

                      <ol className="list-decimal pl-5 space-y-1 text-[13px] text-on-surface-variant leading-relaxed">
                        <li>{activeMfs.instruction}</li>
                        <li>
                          টাকা পাঠানোর পর আপনার SMS থেকে{' '}
                          <strong className="text-on-surface">
                            Transaction ID (TrxID)
                          </strong>{' '}
                          সংগ্রহ করুন।
                        </li>
                        <li>
                          নিচে আপনার প্রেরক নাম্বার ও Transaction ID লিখে অর্ডার
                          কনফার্ম করুন।
                        </li>
                      </ol>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        <div className="space-y-1">
                          <label
                            htmlFor="mfsSenderPhone"
                            className="block text-[13px] font-semibold text-on-surface"
                          >
                            যে নাম্বার থেকে টাকা পাঠিয়েছেন *
                          </label>
                          <input
                            id="mfsSenderPhone"
                            type="tel"
                            value={paymentSenderPhone}
                            onChange={(e) => {
                              setPaymentSenderPhone(e.target.value);
                              if (errors.senderPhone) {
                                setErrors((prev) => ({
                                  ...prev,
                                  senderPhone: undefined,
                                }));
                              }
                            }}
                            placeholder="উদা: 017XXXXXXXX"
                            className={`w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[15px] tabular-nums focus:outline-none focus:ring-2 ${
                              errors.senderPhone
                                ? 'ring-2 ring-error'
                                : 'focus:ring-primary'
                            }`}
                          />
                          {errors.senderPhone && (
                            <p className="text-[12px] font-medium text-error">
                              {errors.senderPhone}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor="mfsTrxId"
                            className="block text-[13px] font-semibold text-on-surface"
                          >
                            Transaction ID (TrxID) *
                          </label>
                          <input
                            id="mfsTrxId"
                            type="text"
                            value={paymentTrxId}
                            onChange={(e) => {
                              setPaymentTrxId(e.target.value.toUpperCase());
                              if (errors.trxId) {
                                setErrors((prev) => ({
                                  ...prev,
                                  trxId: undefined,
                                }));
                              }
                            }}
                            placeholder="উদা: BKS9A2K7X1"
                            className={`w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[15px] font-mono uppercase focus:outline-none focus:ring-2 ${
                              errors.trxId
                                ? 'ring-2 ring-error'
                                : 'focus:ring-primary'
                            }`}
                          />
                          {errors.trxId && (
                            <p className="text-[12px] font-medium text-error">
                              {errors.trxId}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="mfsAmount"
                          className="block text-[13px] font-semibold text-on-surface"
                        >
                          পরিশোধিত টাকার পরিমাণ (৳)
                        </label>
                        <input
                          id="mfsAmount"
                          type="number"
                          min={1}
                          value={paymentSubmittedAmount || String(grandTotal)}
                          onChange={(e) =>
                            setPaymentSubmittedAmount(e.target.value)
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[15px] tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Summary Box */}
              <div className="p-5 rounded-2xl bg-surface-container-lowest shadow-sm space-y-2.5">
                <div className="flex justify-between items-center gap-4 text-[15px] text-on-surface-variant">
                  <span>নির্বাচিত মধু:</span>
                  <span className="font-medium text-on-surface text-right">
                    {selectedPkg.summaryName}
                    {quantity > 1 ? ` × ${toBanglaDigits(quantity)} টি` : ''}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[15px] text-on-surface-variant">
                  <span>পণ্যের মূল্য:</span>
                  <span className="font-medium text-on-surface tabular-nums">
                    {formatBanglaCurrency(productSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[15px] text-on-surface-variant">
                  <span>ডেলিভারি চার্জ:</span>
                  <span
                    className={`tabular-nums ${
                      deliveryFee === 0
                        ? 'font-bold text-secondary'
                        : 'font-medium text-on-surface'
                    }`}
                  >
                    {deliveryFee === 0
                      ? 'ফ্রি ডেলিভারি (৳ ০)'
                      : formatBanglaCurrency(deliveryFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-outline-variant/25 flex justify-between items-center text-[18px] sm:text-[20px] font-bold text-on-surface">
                  <span>সর্বমোট প্রদেয় মূল্য:</span>
                  <span className="text-primary font-bold text-[24px] sm:text-[26px] tabular-nums">
                    {formatBanglaCurrency(grandTotal)}
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <div className="space-y-3 pt-2">
                {submitError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-lg shrink-0">
                      error
                    </span>
                    <span>{submitError}</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 px-6 rounded-2xl bg-primary text-on-primary hover:bg-primary-container text-[18px] sm:text-[20px] font-bold shadow-xl shadow-primary/25 transition-all flex items-center justify-center gap-3 disabled:opacity-75 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-2xl">
                        sync
                      </span>
                      <span>অর্ডার প্রসেস হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-2xl">
                        check_circle
                      </span>
                      <span>
                        {paymentMethod === 'cod'
                          ? 'অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)'
                          : 'অর্ডার কনফার্ম করুন'}
                      </span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-2 text-center text-[12px] font-semibold text-on-surface-variant">
                  <span className="material-symbols-outlined text-secondary text-base">
                    support_agent
                  </span>
                  <span>
                    অর্ডারের পর আমাদের প্রতিনিধি আপনাকে কল করে ঠিকানা নিশ্চিত করবেন।
                  </span>
                </div>
              </div>
            </form>
          ) : (
            /* Order Success Receipt State */
            <div className="p-6 sm:p-8 rounded-2xl bg-secondary/10 border border-secondary/20 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-secondary/15 text-secondary flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined icon-filled text-4xl">
                  task_alt
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-[13px] font-bold text-secondary tracking-wide">
                  অর্ডার আইডি: #{confirmedOrder.orderId}
                </p>
                <h4 className="text-[22px] sm:text-[26px] font-bold text-secondary">
                  ধন্যবাদ, {confirmedOrder.customerName}! আপনার অর্ডারটি সফলভাবে
                  গ্রহণ করা হয়েছে।
                </h4>
                <p className="text-[15px] text-on-surface max-w-xl mx-auto">
                  আমাদের কাস্টমার কেয়ার প্রতিনিধি কিছুক্ষণের মধ্যে{' '}
                  <span className="font-bold tabular-nums">
                    {confirmedOrder.customerPhone}
                  </span>{' '}
                  নাম্বারে কল করে অর্ডারটি নিশ্চিত করবেন।
                </p>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-5 text-left max-w-lg mx-auto space-y-2 text-[14px] shadow-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-on-surface-variant">প্যাকেজ:</span>
                  <span className="font-semibold text-on-surface text-right">
                    {confirmedOrder.packageName} (
                    {toBanglaDigits(confirmedOrder.quantity)} টি)
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-on-surface-variant">ডেলিভারি ঠিকানা:</span>
                  <span className="font-medium text-on-surface text-right">
                    {confirmedOrder.customerAddress}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-on-surface-variant">পেমেন্ট পদ্ধতি:</span>
                  <span className="font-semibold text-secondary">
                    {confirmedOrder.paymentMethod === 'cod'
                      ? 'ক্যাশ অন ডেলিভারি'
                      : confirmedOrder.paymentMethod === 'bkash'
                        ? 'বিকাশ (bKash)'
                        : confirmedOrder.paymentMethod === 'nagad'
                          ? 'নগদ (Nagad)'
                          : 'রকেট (Rocket)'}
                  </span>
                </div>
                {confirmedOrder.paymentTrxId && (
                  <div className="flex justify-between gap-4">
                    <span className="text-on-surface-variant">Transaction ID:</span>
                    <span className="font-mono font-bold text-secondary">
                      {confirmedOrder.paymentTrxId} (যাচাইয়ের অপেক্ষায়)
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-outline-variant/25 flex justify-between gap-4 text-[16px] font-bold">
                  <span className="text-on-surface">সর্বমোট বিল:</span>
                  <span className="text-primary tabular-nums">
                    {formatBanglaCurrency(confirmedOrder.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `নতুন অর্ডার #${confirmedOrder.orderId}\nনাম: ${confirmedOrder.customerName}\nমোবাইল: ${confirmedOrder.customerPhone}\nপণ্য: ${confirmedOrder.packageName} (${confirmedOrder.quantity} টি)\nপেমেন্ট: ${confirmedOrder.paymentMethod.toUpperCase()}${confirmedOrder.paymentTrxId ? ` (Sender: ${confirmedOrder.paymentSenderPhone}, TrxID: ${confirmedOrder.paymentTrxId})` : ''}\nঠিকানা: ${confirmedOrder.customerAddress}\nমোট: ৳${confirmedOrder.totalAmount}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-secondary text-on-secondary text-[14px] font-bold hover:bg-on-secondary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">chat</span>
                  <span>WhatsApp-এ রসিদ পাঠান</span>
                </a>
                <button
                  type="button"
                  onClick={handleResetOrder}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-surface-container-lowest text-on-surface text-[14px] font-bold hover:bg-surface-container-high transition-colors shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">
                    add_shopping_cart
                  </span>
                  <span>আরেকটি অর্ডার করুন</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
