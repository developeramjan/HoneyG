import { FormEvent, useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  BusinessSettings,
  COURIER_STATUS_LIST,
  CourierStatus,
  Customer,
  ORDER_STATUS_LIST,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistoryEntry,
  PAYMENT_METHOD_LIST,
  PAYMENT_TYPE_LIST,
  PaymentMethod,
  PaymentRecord,
  PaymentType,
  Product,
  buildCourierTrackingUrl,
  formatBDDate,
  formatBDDateTime,
  formatBDT,
  getCourierStatusBadgeClass,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
  nowDateTimeLocal,
  todayISO,
} from '../../types/erp';
import { CreateOrderInput, RecordPaymentInput } from '../../services/erpService';

// =============================================================================
// 1. Create / Edit Order Modal
// =============================================================================
interface OrderFormModalProps {
  open: boolean;
  editingOrder: Order | null;
  products: Product[];
  customers: Customer[];
  settings: BusinessSettings;
  nextInvoiceNumber: string;
  onClose: () => void;
  onSubmit: (data: CreateOrderInput, existing?: Order | null) => Promise<void>;
}

export function OrderFormModal({
  open,
  editingOrder,
  products,
  customers,
  settings,
  nextInvoiceNumber,
  onClose,
  onSubmit,
}: OrderFormModalProps) {
  const [invoiceNumber, setInvoiceNumber] = useState(nextInvoiceNumber);
  const [orderDate, setOrderDate] = useState(nowDateTimeLocal());
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [items, setItems] = useState<OrderItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [deliveryCharge, setDeliveryCharge] = useState(settings.defaultDeliveryInside);
  const [initialPaidAmount, setInitialPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [paymentTransactionId, setPaymentTransactionId] = useState('');
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('New Order');
  const [courierName, setCourierName] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [courierCharge, setCourierCharge] = useState(0);
  const [courierStatus, setCourierStatus] = useState<CourierStatus>('Pending Dispatch');
  const [dispatchDate, setDispatchDate] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (editingOrder) {
      setInvoiceNumber(editingOrder.invoiceNumber);
      setOrderDate(editingOrder.orderDate);
      setCustomerId(editingOrder.customerId);
      setCustomerName(editingOrder.customerName);
      setCustomerPhone(editingOrder.customerPhone);
      setCustomerAddress(editingOrder.customerAddress);
      setItems(editingOrder.items.length > 0 ? editingOrder.items : []);
      setDiscount(editingOrder.discount);
      setDeliveryCharge(editingOrder.deliveryCharge);
      setInitialPaidAmount(editingOrder.paidAmount);
      setPaymentMethod(editingOrder.paymentMethod);
      setPaymentTransactionId('');
      setOrderStatus(editingOrder.orderStatus);
      setCourierName(editingOrder.courierName);
      setTrackingId(editingOrder.trackingId);
      setCourierCharge(editingOrder.courierCharge);
      setCourierStatus(editingOrder.courierStatus);
      setDispatchDate(editingOrder.dispatchDate);
      setDeliveryDate(editingOrder.deliveryDate);
      setDeliveryNotes(editingOrder.deliveryNotes);
      setNotes(editingOrder.notes);
    } else {
      setInvoiceNumber(nextInvoiceNumber);
      setOrderDate(nowDateTimeLocal());
      setCustomerId('');
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      const firstProd = products[0];
      setItems(
        firstProd
          ? [
              {
                productId: firstProd.id,
                productName: firstProd.name,
                sku: firstProd.sku,
                quantity: 1,
                unitPrice: firstProd.sellingPrice,
                purchaseCost: firstProd.purchaseCost,
                lineTotal: firstProd.sellingPrice,
              },
            ]
          : [
              {
                productId: 'custom_item',
                productName: '',
                sku: 'CUSTOM',
                quantity: 1,
                unitPrice: 0,
                purchaseCost: 0,
                lineTotal: 0,
              },
            ]
      );
      setDiscount(0);
      setDeliveryCharge(settings.defaultDeliveryInside);
      setInitialPaidAmount(0);
      setPaymentMethod('Cash');
      setPaymentTransactionId('');
      setOrderStatus('New Order');
      setCourierName('');
      setTrackingId('');
      setCourierCharge(0);
      setCourierStatus('Pending Dispatch');
      setDispatchDate('');
      setDeliveryDate('');
      setDeliveryNotes('');
      setNotes('');
    }
  }, [open, editingOrder, nextInvoiceNumber, products, settings.defaultDeliveryInside]);

  if (!open) return null;

  const subtotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  const totalAmount = Math.max(0, subtotal - discount + deliveryCharge);
  const duePreview = Math.max(
    0,
    totalAmount - (editingOrder ? editingOrder.paidAmount : initialPaidAmount)
  );

  const handleSelectExistingCustomer = (cid: string) => {
    setCustomerId(cid);
    const found = customers.find((c) => c.id === cid);
    if (found) {
      setCustomerName(found.name);
      setCustomerPhone(found.phone);
      setCustomerAddress(found.address);
    }
  };

  const updateItemRow = (index: number, patch: Partial<OrderItem>) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const next = { ...row, ...patch };
        next.lineTotal = Math.max(1, next.quantity) * Math.max(0, next.unitPrice);
        return next;
      })
    );
  };

  const handleProductPick = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    updateItemRow(index, {
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      unitPrice: prod.sellingPrice,
      purchaseCost: prod.purchaseCost,
    });
  };

  const addItemRow = () => {
    const prod = products[0];
    setItems((prev) => [
      ...prev,
      prod
        ? {
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            quantity: 1,
            unitPrice: prod.sellingPrice,
            purchaseCost: prod.purchaseCost,
            lineTotal: prod.sellingPrice,
          }
        : {
            productId: `custom_${Date.now()}`,
            productName: '',
            sku: 'CUSTOM',
            quantity: 1,
            unitPrice: 0,
            purchaseCost: 0,
            lineTotal: 0,
          },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!customerName.trim() || customerPhone.trim().length < 6) {
      setFormError('Customer name and valid phone number (min 6 digits) are required.');
      return;
    }
    const validItems = items.filter((it) => it.productName.trim().length > 0 && it.quantity >= 1);
    if (validItems.length === 0) {
      setFormError('Please add at least one product item with a valid name and quantity.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          invoiceNumber: invoiceNumber.trim() || nextInvoiceNumber,
          orderDate,
          customerId: customerId || undefined,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerAddress: customerAddress.trim(),
          items: validItems,
          discount,
          deliveryCharge,
          initialPaidAmount,
          paymentMethod,
          paymentTransactionId,
          orderStatus,
          courierName,
          trackingId,
          courierCharge,
          courierStatus,
          dispatchDate,
          deliveryDate,
          deliveryNotes,
          notes,
        },
        editingOrder
      );
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save order.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-surface-container-lowest border border-outline-variant/60 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/40 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-on-surface">
              {editingOrder ? `Edit Order ${editingOrder.invoiceNumber}` : 'Create New Order'}
            </h2>
            <p className="text-xs text-on-surface-variant">
              Stock deducts automatically on "{settings.deductStockOnStatus}" status
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          {formError && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">
              {formError}
            </div>
          )}

          {/* Invoice & Customer Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Invoice / Order ID *
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-semibold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Order Date & Time *
              </label>
              <input
                type="datetime-local"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Select Existing Customer
              </label>
              <select
                value={customerId}
                onChange={(e) => handleSelectExistingCustomer(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              >
                <option value="">+ New Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. তানভীর আহমেদ"
                required
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Customer Phone *
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                required
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Order Status
              </label>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-semibold"
              >
                {ORDER_STATUS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Delivery Address *
            </label>
            <input
              type="text"
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              placeholder="House, Road, Area, Thana, District"
              required
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>

          {/* Product Items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-on-surface uppercase tracking-wide">
                Order Products
              </label>
              <button
                type="button"
                onClick={addItemRow}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">add_circle</span>
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/40"
                >
                  <div className="col-span-12 sm:col-span-5">
                    {products.length > 0 ? (
                      <select
                        value={item.productId}
                        onChange={(e) => handleProductPick(idx, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-xs font-medium"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stock: {p.availableStock})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={item.productName}
                        onChange={(e) =>
                          updateItemRow(idx, { productName: e.target.value })
                        }
                        placeholder="Product name"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-xs"
                      />
                    )}
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        updateItemRow(idx, { quantity: Math.max(1, Number(e.target.value) || 1) })
                      }
                      aria-label="Quantity"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-xs tabular-nums"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItemRow(idx, { unitPrice: Math.max(0, Number(e.target.value) || 0) })
                      }
                      aria-label="Unit Price"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-xs tabular-nums"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2 text-right text-xs font-bold text-on-surface tabular-nums">
                    {formatBDT(item.quantity * item.unitPrice)}
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      disabled={items.length <= 1}
                      onClick={() => removeItemRow(idx)}
                      className="p-1 rounded-lg text-on-surface-variant hover:text-error disabled:opacity-30 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing & Initial Payment */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Discount (৳)
              </label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Delivery Charge (৳)
              </label>
              <input
                type="number"
                min={0}
                value={deliveryCharge}
                onChange={(e) => setDeliveryCharge(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              >
                {PAYMENT_METHOD_LIST.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            {!editingOrder ? (
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Advance / Paid Now (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalAmount}
                  value={initialPaidAmount}
                  onChange={(e) =>
                    setInitialPaidAmount(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Paid (via Payment Ledger)
                </label>
                <div className="px-3 py-2 rounded-xl bg-surface-container-high text-sm font-bold text-secondary tabular-nums">
                  {formatBDT(editingOrder.paidAmount)}
                </div>
              </div>
            )}
          </div>

          {!editingOrder && initialPaidAmount > 0 && (
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Transaction ID (optional)
              </label>
              <input
                type="text"
                value={paymentTransactionId}
                onChange={(e) => setPaymentTransactionId(e.target.value)}
                placeholder="e.g. bKash TrxID"
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              />
            </div>
          )}

          {/* Courier & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Courier Company
              </label>
              <select
                value={courierName}
                onChange={(e) => {
                  const val = e.target.value;
                  setCourierName(val);
                  const found = settings.couriers.find((c) => c.name === val);
                  if (found && courierCharge === 0) setCourierCharge(found.defaultCharge);
                }}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              >
                <option value="">Not Assigned Yet</option>
                {settings.couriers.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Tracking ID
              </label>
              <input
                type="text"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                placeholder="Consignment / Tracking #"
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Courier Cost (৳)
              </label>
              <input
                type="number"
                min={0}
                value={courierCharge}
                onChange={(e) => setCourierCharge(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Order Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Special packing instructions, gift note, delivery timing..."
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>

          {/* Live Summary Bar */}
          <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/50 flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="flex flex-wrap items-center gap-5 tabular-nums">
              <span>
                Subtotal: <strong>{formatBDT(subtotal)}</strong>
              </span>
              <span>
                Total: <strong className="text-primary text-base">{formatBDT(totalAmount)}</strong>
              </span>
              <span>
                Due:{' '}
                <strong className={duePreview > 0 ? 'text-error' : 'text-secondary'}>
                  {formatBDT(duePreview)}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? 'Saving...'
                  : editingOrder
                    ? 'Save Order Changes'
                    : 'Create Order'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// =============================================================================
// 2. Order Details & Visual Status Timeline Drawer
// =============================================================================
interface OrderDetailsDrawerProps {
  order: Order | null;
  orderPayments: PaymentRecord[];
  settings: BusinessSettings;
  onClose: () => void;
  onUpdateStatus: (order: Order) => void;
  onRecordPayment: (order: Order) => void;
  onEditCourier: (order: Order) => void;
  onPrintInvoice: (order: Order) => void;
}

export function OrderDetailsDrawer({
  order,
  orderPayments,
  settings,
  onClose,
  onUpdateStatus,
  onRecordPayment,
  onEditCourier,
  onPrintInvoice,
}: OrderDetailsDrawerProps) {
  const [history, setHistory] = useState<OrderStatusHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (!order) return;
    setLoadingHistory(true);
    const q = query(
      collection(db, 'orders', order.id, 'statusHistory'),
      where('ownerUid', '==', order.ownerUid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderStatusHistoryEntry, 'id'>),
          }))
          .sort((a, b) => {
            const ta =
              a.changedAt && typeof a.changedAt === 'object' && 'toMillis' in a.changedAt
                ? (a.changedAt as { toMillis: () => number }).toMillis()
                : 0;
            const tb =
              b.changedAt && typeof b.changedAt === 'object' && 'toMillis' in b.changedAt
                ? (b.changedAt as { toMillis: () => number }).toMillis()
                : 0;
            return tb - ta;
          });
        setHistory(list);
        setLoadingHistory(false);
      },
      (err) => {
        setLoadingHistory(false);
        handleFirestoreError(err, OperationType.LIST, `orders/${order.id}/statusHistory`);
      }
    );
    return () => unsub();
  }, [order]);

  if (!order) return null;

  const trackUrl = buildCourierTrackingUrl(
    order.courierName,
    order.trackingId,
    settings.couriers
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-on-background/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl h-full bg-surface-container-lowest border-l border-outline-variant/60 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/40 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-primary tabular-nums">
                {order.invoiceNumber}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-md text-xs font-semibold ${getOrderStatusBadgeClass(
                  order.orderStatus
                )}`}
              >
                {order.orderStatus}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-xs font-semibold ${getPaymentStatusBadgeClass(
                  order.paymentStatus
                )}`}
              >
                {order.paymentStatus}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
              Placed on {formatBDDateTime(order.orderDate)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Quick Actions Bar */}
        <div className="px-6 py-3 border-b border-outline-variant/40 flex flex-wrap items-center gap-2 bg-surface">
          <button
            type="button"
            onClick={() => onUpdateStatus(order)}
            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">published_with_changes</span>
            Update Status
          </button>
          <button
            type="button"
            onClick={() => onRecordPayment(order)}
            className="px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-semibold hover:bg-on-secondary-container cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">payments</span>
            Record Payment
          </button>
          <button
            type="button"
            onClick={() => onEditCourier(order)}
            className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">local_shipping</span>
            Courier
          </button>
          <button
            type="button"
            onClick={() => onPrintInvoice(order)}
            className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-sm">print</span>
            Print Invoice
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Customer & Courier Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-surface-container-low space-y-1.5 text-xs">
              <p className="font-bold text-on-surface-variant uppercase tracking-wide text-[11px]">
                Customer Information
              </p>
              <p className="text-sm font-bold text-on-surface">{order.customerName}</p>
              <p className="text-on-surface-variant tabular-nums">{order.customerPhone}</p>
              <p className="text-on-surface-variant leading-relaxed">
                {order.customerAddress || 'No address provided'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-surface-container-low space-y-1.5 text-xs">
              <p className="font-bold text-on-surface-variant uppercase tracking-wide text-[11px]">
                Courier & Logistics
              </p>
              <p className="text-sm font-bold text-on-surface">
                {order.courierName || 'Not Assigned'}
              </p>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getCourierStatusBadgeClass(
                    order.courierStatus
                  )}`}
                >
                  {order.courierStatus}
                </span>
                {order.courierCharge > 0 && (
                  <span className="text-on-surface-variant tabular-nums">
                    Cost: {formatBDT(order.courierCharge)}
                  </span>
                )}
              </div>
              {order.trackingId && (
                <p className="pt-0.5">
                  Tracking:{' '}
                  {trackUrl ? (
                    <a
                      href={trackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary font-bold hover:underline"
                    >
                      {order.trackingId} ↗
                    </a>
                  ) : (
                    <span className="font-mono font-semibold">{order.trackingId}</span>
                  )}
                </p>
              )}
              {order.dispatchDate && (
                <p className="text-on-surface-variant">
                  Dispatched: {formatBDDate(order.dispatchDate)}
                </p>
              )}
            </div>
          </div>

          {/* Line Items & Totals */}
          <div className="rounded-xl border border-outline-variant/50 overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-semibold">
                  <th className="py-2.5 px-3">Product</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Price</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {order.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3 font-medium text-on-surface">
                      {it.productName}
                      <span className="block text-[11px] text-on-surface-variant">
                        SKU: {it.sku}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{it.quantity}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {formatBDT(it.unitPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      {formatBDT(it.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-4 bg-surface-container-low/60 space-y-1.5 text-xs tabular-nums border-t border-outline-variant/40">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="font-semibold">{formatBDT(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-secondary">
                  <span>Discount</span>
                  <span>- {formatBDT(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Customer Delivery Charge</span>
                <span>{formatBDT(order.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-on-surface pt-1.5 border-t border-outline-variant/40">
                <span>Total Order Amount</span>
                <span className="text-primary">{formatBDT(order.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-secondary font-semibold">
                <span>Total Paid</span>
                <span>{formatBDT(order.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-error font-bold">
                <span>Remaining Due</span>
                <span>{formatBDT(order.dueAmount)}</span>
              </div>
            </div>
          </div>

          {/* Linked Payment Records */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-on-surface">
              Payment Records ({orderPayments.length})
            </h3>
            {orderPayments.length === 0 ? (
              <p className="text-xs text-on-surface-variant p-3 rounded-xl bg-surface-container-low">
                No payment transactions recorded yet for this order.
              </p>
            ) : (
              <div className="space-y-2">
                {orderPayments.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-on-surface">
                        {p.paymentType} • {p.paymentMethod}
                        {p.transactionId ? ` (${p.transactionId})` : ''}
                      </p>
                      <p className="text-on-surface-variant">
                        {formatBDDate(p.paymentDate)} {p.notes ? `· ${p.notes}` : ''}
                      </p>
                    </div>
                    <span
                      className={`font-bold tabular-nums text-sm ${
                        p.paymentType === 'Refund' ? 'text-error' : 'text-secondary'
                      }`}
                    >
                      {p.paymentType === 'Refund' ? '-' : '+'}
                      {formatBDT(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Visual Order Status Timeline */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-on-surface">
              Order Status Timeline
            </h3>
            {loadingHistory ? (
              <p className="text-xs text-on-surface-variant">Loading status history...</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-on-surface-variant">No timeline entries found.</p>
            ) : (
              <ol className="relative border-l-2 border-outline-variant/60 ml-2.5 space-y-4">
                {history.map((entry, index) => (
                  <li key={entry.id} className="ml-5 relative">
                    <span
                      className={`absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full border-2 border-surface-container-lowest ${
                        index === 0 ? 'bg-primary' : 'bg-outline-variant'
                      }`}
                    />
                    <div className="p-3 rounded-xl bg-surface-container-low space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${getOrderStatusBadgeClass(
                            entry.status
                          )}`}
                        >
                          {entry.status}
                        </span>
                        <span className="text-[11px] text-on-surface-variant tabular-nums">
                          {formatBDDateTime(entry.changedAt)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-xs text-on-surface">{entry.note}</p>
                      )}
                      <p className="text-[11px] text-on-surface-variant">
                        Updated by {entry.changedBy}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 3. Update Order Status Modal
// =============================================================================
interface StatusUpdateModalProps {
  order: Order | null;
  deductRule: 'Order Confirmed' | 'Processing';
  onClose: () => void;
  onConfirm: (order: Order, status: OrderStatus, note: string) => Promise<void>;
}

export function StatusUpdateModal({
  order,
  deductRule,
  onClose,
  onConfirm,
}: StatusUpdateModalProps) {
  const [status, setStatus] = useState<OrderStatus>('Order Confirmed');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (order) {
      setStatus(order.orderStatus);
      setNote('');
    }
  }, [order]);

  if (!order) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm(order, status, note);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/60 p-6 space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-on-surface">
            Update Status • {order.invoiceNumber}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Workflow Stage
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-semibold"
            >
              {ORDER_STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface-variant">
            Stock status:{' '}
            <strong className="text-on-surface">
              {order.stockDeducted ? 'Already deducted' : `Will deduct on ${deductRule}`}
            </strong>
            . Cancelling or returning restores stock automatically without duplication.
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Timeline Note
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note recorded in status history..."
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-outline-variant text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Updating...' : 'Save Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =============================================================================
// 4. Record Payment Modal
// =============================================================================
interface RecordPaymentModalProps {
  order: Order | null;
  orders: Order[];
  onClose: () => void;
  onConfirm: (order: Order, input: RecordPaymentInput) => Promise<void>;
}

export function RecordPaymentModal({
  order: initialOrder,
  orders,
  onClose,
  onConfirm,
}: RecordPaymentModalProps) {
  const [selectedOrderId, setSelectedOrderId] = useState(initialOrder?.id ?? '');
  const [amount, setAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bKash');
  const [paymentType, setPaymentType] = useState<PaymentType>('Partial');
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [transactionId, setTransactionId] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const activeOrder =
    initialOrder ?? orders.find((o) => o.id === selectedOrderId) ?? null;

  useEffect(() => {
    const target = initialOrder ?? orders.find((o) => o.dueAmount > 0) ?? orders[0] ?? null;
    if (target) {
      setSelectedOrderId(target.id);
      setAmount(target.dueAmount > 0 ? target.dueAmount : target.totalAmount);
      setPaymentType(target.dueAmount === target.totalAmount ? 'Full' : 'Partial');
      setPaymentMethod(target.paymentMethod || 'Cash');
    }
    setPaymentDate(todayISO());
    setTransactionId('');
    setNotes('');
  }, [initialOrder, orders]);

  if (!initialOrder && orders.length === 0) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeOrder || amount <= 0) return;
    setSaving(true);
    try {
      await onConfirm(activeOrder, {
        amount,
        paymentMethod,
        paymentType,
        paymentDate,
        transactionId,
        notes,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/60 p-6 space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-on-surface">
            Record Payment {activeOrder ? `• ${activeOrder.invoiceNumber}` : ''}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {!initialOrder && (
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Select Order *
              </label>
              <select
                value={selectedOrderId}
                onChange={(e) => {
                  setSelectedOrderId(e.target.value);
                  const found = orders.find((o) => o.id === e.target.value);
                  if (found) setAmount(found.dueAmount > 0 ? found.dueAmount : found.totalAmount);
                }}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.invoiceNumber} — {o.customerName} (Due: {formatBDT(o.dueAmount)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeOrder && (
            <div className="p-3 rounded-xl bg-surface-container-low grid grid-cols-3 gap-2 text-xs tabular-nums">
              <div>
                <p className="text-on-surface-variant">Order Total</p>
                <p className="font-bold text-on-surface">{formatBDT(activeOrder.totalAmount)}</p>
              </div>
              <div>
                <p className="text-on-surface-variant">Already Paid</p>
                <p className="font-bold text-secondary">{formatBDT(activeOrder.paidAmount)}</p>
              </div>
              <div>
                <p className="text-on-surface-variant">Remaining Due</p>
                <p className="font-bold text-error">{formatBDT(activeOrder.dueAmount)}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Amount (৳) *
              </label>
              <input
                type="number"
                min={1}
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Payment Type
              </label>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as PaymentType)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              >
                {PAYMENT_TYPE_LIST.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              >
                {PAYMENT_METHOD_LIST.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Payment Date
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Transaction ID (TrxID / Reference)
            </label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. BKA92817X"
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Payment Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note..."
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-outline-variant text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !activeOrder || amount <= 0}
              className="px-5 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-bold hover:bg-on-secondary-container disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Recording...' : 'Save Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =============================================================================
// 5. Assign / Update Courier Modal
// =============================================================================
interface CourierModalProps {
  order: Order | null;
  settings: BusinessSettings;
  onClose: () => void;
  onConfirm: (
    order: Order,
    payload: {
      courierName: string;
      trackingId: string;
      courierCharge: number;
      courierStatus: CourierStatus;
      dispatchDate: string;
      deliveryDate: string;
      deliveryNotes: string;
      syncOrderStatus: boolean;
    }
  ) => Promise<void>;
}

export function CourierModal({
  order,
  settings,
  onClose,
  onConfirm,
}: CourierModalProps) {
  const [courierName, setCourierName] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [courierCharge, setCourierCharge] = useState(0);
  const [courierStatus, setCourierStatus] = useState<CourierStatus>('Dispatched');
  const [dispatchDate, setDispatchDate] = useState(todayISO());
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [syncOrderStatus, setSyncOrderStatus] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!order) return;
    setCourierName(order.courierName || settings.couriers[0]?.name || '');
    setTrackingId(order.trackingId);
    setCourierCharge(
      order.courierCharge || settings.couriers[0]?.defaultCharge || 80
    );
    setCourierStatus(
      order.courierStatus === 'Pending Dispatch' ? 'Dispatched' : order.courierStatus
    );
    setDispatchDate(order.dispatchDate || todayISO());
    setDeliveryDate(order.deliveryDate || '');
    setDeliveryNotes(order.deliveryNotes || '');
    setSyncOrderStatus(true);
  }, [order, settings.couriers]);

  if (!order) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm(order, {
        courierName,
        trackingId,
        courierCharge,
        courierStatus,
        dispatchDate,
        deliveryDate,
        deliveryNotes,
        syncOrderStatus,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/60 p-6 space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-on-surface">
            Courier Logistics • {order.invoiceNumber}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Courier Company
            </label>
            <select
              value={courierName}
              onChange={(e) => {
                setCourierName(e.target.value);
                const found = settings.couriers.find((c) => c.name === e.target.value);
                if (found) setCourierCharge(found.defaultCharge);
              }}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-medium"
            >
              <option value="">Select Courier</option>
              {settings.couriers.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Tracking Number
              </label>
              <input
                type="text"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                placeholder="e.g. SF-4092817"
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Courier Charge (৳)
              </label>
              <input
                type="number"
                min={0}
                value={courierCharge}
                onChange={(e) => setCourierCharge(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Courier Status
              </label>
              <select
                value={courierStatus}
                onChange={(e) => setCourierStatus(e.target.value as CourierStatus)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-semibold"
              >
                {COURIER_STATUS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Dispatch Date
              </label>
              <input
                type="date"
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Delivery Date (if delivered)
            </label>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Delivery Notes
            </label>
            <input
              type="text"
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder="Hub details, rider contact, delivery remarks..."
              className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={syncOrderStatus}
              onChange={(e) => setSyncOrderStatus(e.target.checked)}
              className="accent-primary w-4 h-4"
            />
            <span>Automatically sync main Order Status & record timeline entry</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-outline-variant text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Courier Info'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =============================================================================
// 6. Printable Invoice Modal
// =============================================================================
interface InvoicePrintModalProps {
  order: Order | null;
  settings: BusinessSettings;
  onClose: () => void;
}

export function InvoicePrintModal({
  order,
  settings,
  onClose,
}: InvoicePrintModalProps) {
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-xs print:bg-white print:p-0 print:static"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] rounded-2xl bg-white border border-outline-variant/60 shadow-2xl flex flex-col overflow-hidden print:max-h-none print:shadow-none print:border-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-3 bg-surface-container-low border-b border-outline-variant/40 flex items-center justify-between print:hidden">
          <h3 className="text-sm font-bold text-on-surface">
            Invoice Preview — {order.invoiceNumber}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-container flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">print</span>
              <span>Print Invoice</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-8 overflow-y-auto space-y-6 text-on-surface">
          <div className="flex items-start justify-between gap-4 border-b border-outline-variant/50 pb-5">
            <div>
              <h1 className="font-display text-2xl font-bold text-primary">
                {settings.businessName}
              </h1>
              <p className="text-xs text-on-surface-variant mt-0.5">{settings.tagline}</p>
              <p className="text-xs text-on-surface-variant mt-2">{settings.address}</p>
              <p className="text-xs text-on-surface-variant tabular-nums">
                Phone: {settings.phone} • {settings.email}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-widest font-bold text-on-surface-variant">
                INVOICE
              </p>
              <p className="text-xl font-bold text-on-surface tabular-nums mt-0.5">
                #{order.invoiceNumber}
              </p>
              <p className="text-xs text-on-surface-variant mt-1 tabular-nums">
                Date: {formatBDDate(order.orderDate)}
              </p>
              <span
                className={`inline-block mt-2 px-2.5 py-0.5 rounded-md text-xs font-bold ${getPaymentStatusBadgeClass(
                  order.paymentStatus
                )}`}
              >
                {order.paymentStatus}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 text-xs">
            <div className="space-y-1">
              <p className="font-bold text-on-surface-variant uppercase">Bill / Ship To</p>
              <p className="text-sm font-bold text-on-surface">{order.customerName}</p>
              <p className="tabular-nums">{order.customerPhone}</p>
              <p className="text-on-surface-variant leading-relaxed">{order.customerAddress}</p>
            </div>
            <div className="space-y-1 text-right">
              <p className="font-bold text-on-surface-variant uppercase">Delivery Details</p>
              <p>Courier: {order.courierName || 'Standard Delivery'}</p>
              {order.trackingId && <p className="font-mono">Tracking: {order.trackingId}</p>}
              <p>Payment Method: {order.paymentMethod}</p>
              <p>Order Status: {order.orderStatus}</p>
            </div>
          </div>

          <table className="w-full text-left text-xs border-collapse border border-outline-variant/50">
            <thead>
              <tr className="bg-surface-container-low font-bold">
                <th className="py-2.5 px-3 border-b border-outline-variant/50">#</th>
                <th className="py-2.5 px-3 border-b border-outline-variant/50">Product</th>
                <th className="py-2.5 px-3 border-b border-outline-variant/50 text-right">Qty</th>
                <th className="py-2.5 px-3 border-b border-outline-variant/50 text-right">Unit Price</th>
                <th className="py-2.5 px-3 border-b border-outline-variant/50 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it, i) => (
                <tr key={i} className="border-b border-outline-variant/30">
                  <td className="py-2.5 px-3 tabular-nums">{i + 1}</td>
                  <td className="py-2.5 px-3 font-medium">
                    {it.productName}
                    <span className="block text-[10px] text-on-surface-variant">{it.sku}</span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{it.quantity}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {formatBDT(it.unitPrice)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                    {formatBDT(it.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-full max-w-xs space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span>{formatBDT(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-secondary">
                  <span>Discount</span>
                  <span>- {formatBDT(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Delivery Charge</span>
                <span>{formatBDT(order.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-outline-variant">
                <span>Grand Total</span>
                <span className="text-primary">{formatBDT(order.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-secondary font-semibold">
                <span>Paid Amount</span>
                <span>{formatBDT(order.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-error pt-1">
                <span>Cash Payable (Due)</span>
                <span>{formatBDT(order.dueAmount)}</span>
              </div>
            </div>
          </div>

          {order.notes && (
            <div className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface-variant">
              <strong>Note:</strong> {order.notes}
            </div>
          )}

          <div className="pt-6 border-t border-outline-variant/40 text-center text-[11px] text-on-surface-variant">
            Thank you for shopping with {settings.businessName}. Please check the parcel seal on delivery.
          </div>
        </div>
      </div>
    </div>
  );
}
