export type DashboardSection =
  | 'dashboard'
  | 'orders'
  | 'payments'
  | 'courier'
  | 'products'
  | 'customers'
  | 'expenses'
  | 'finance'
  | 'reports'
  | 'settings';

export type OrderStatus =
  | 'New Order'
  | 'Order Confirmed'
  | 'Processing'
  | 'Ready for Courier'
  | 'Courier Dispatched'
  | 'In Transit'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'New Order',
  'Order Confirmed',
  'Processing',
  'Ready for Courier',
  'Courier Dispatched',
  'In Transit',
  'Delivered',
  'Cancelled',
  'Returned',
];

export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid' | 'Refunded';

export const PAYMENT_STATUS_LIST: PaymentStatus[] = [
  'Unpaid',
  'Partially Paid',
  'Paid',
  'Refunded',
];

export type PaymentMethod =
  | 'Cash'
  | 'bKash'
  | 'Nagad'
  | 'Rocket'
  | 'Bank Transfer'
  | 'Card'
  | 'Other';

export const PAYMENT_METHOD_LIST: PaymentMethod[] = [
  'Cash',
  'bKash',
  'Nagad',
  'Rocket',
  'Bank Transfer',
  'Card',
  'Other',
];

export type PaymentType = 'Advance' | 'Partial' | 'Full' | 'Refund';

export const PAYMENT_TYPE_LIST: PaymentType[] = [
  'Advance',
  'Partial',
  'Full',
  'Refund',
];

export type CourierStatus =
  | 'Pending Dispatch'
  | 'Dispatched'
  | 'In Transit'
  | 'Delivered'
  | 'Delivery Failed'
  | 'Returned';

export const COURIER_STATUS_LIST: CourierStatus[] = [
  'Pending Dispatch',
  'Dispatched',
  'In Transit',
  'Delivered',
  'Delivery Failed',
  'Returned',
];

export type ExpenseCategory =
  | 'Product Purchase Cost'
  | 'Courier Expense'
  | 'Packaging Expense'
  | 'Advertising Expense'
  | 'Office Expense'
  | 'Other Expenses';

export const EXPENSE_CATEGORY_LIST: ExpenseCategory[] = [
  'Product Purchase Cost',
  'Courier Expense',
  'Packaging Expense',
  'Advertising Expense',
  'Office Expense',
  'Other Expenses',
];

export type ProductStatus = 'Active' | 'Out of Stock' | 'Draft' | 'Discontinued';

export const PRODUCT_STATUS_LIST: ProductStatus[] = [
  'Active',
  'Out of Stock',
  'Draft',
  'Discontinued',
];

export interface Product {
  id: string;
  ownerUid: string;
  name: string;
  sku: string;
  imageUrl: string;
  purchaseCost: number;
  sellingPrice: number;
  availableStock: number;
  stockSold: number;
  category: string;
  status: ProductStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  id: string;
  ownerUid: string;
  name: string;
  phone: string;
  address: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerWithMetrics extends Customer {
  totalOrders: number;
  totalPurchaseAmount: number;
  totalPaid: number;
  totalDue: number;
  lastOrderDate: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  purchaseCost: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  ownerUid: string;
  invoiceNumber: string;
  orderDate: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderItem[];
  productSummary: string;
  totalQuantity: number;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;
  productCostTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  courierName: string;
  trackingId: string;
  courierCharge: number;
  courierStatus: CourierStatus;
  dispatchDate: string;
  deliveryDate: string;
  deliveryNotes: string;
  notes: string;
  stockDeducted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderStatusHistoryEntry {
  id: string;
  ownerUid: string;
  orderId: string;
  status: OrderStatus;
  note: string;
  changedBy: string;
  changedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  ownerUid: string;
  orderId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentType: PaymentType;
  paymentDate: string;
  transactionId: string;
  notes: string;
  createdAt?: unknown;
}

export interface ExpenseRecord {
  id: string;
  ownerUid: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  notes: string;
  receiptUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CourierConfig {
  name: string;
  trackingUrlTemplate: string;
  defaultCharge: number;
}

export interface BusinessSettings {
  id: string;
  ownerUid: string;
  businessName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  invoicePrefix: string;
  defaultDeliveryInside: number;
  defaultDeliveryOutside: number;
  deductStockOnStatus: 'Order Confirmed' | 'Processing';
  couriers: CourierConfig[];
  updatedAt?: unknown;
}

export interface OrderQuickFilter {
  status?: OrderStatus | 'ALL' | 'PENDING_GROUP';
  paymentStatus?: PaymentStatus | 'ALL' | 'HAS_DUE';
  todayOnly?: boolean;
  courierOnly?: boolean;
}

export const DEFAULT_COURIERS: CourierConfig[] = [
  {
    name: 'Steadfast Courier',
    trackingUrlTemplate: 'https://steadfast.com.bd/t/{trackingId}',
    defaultCharge: 80,
  },
  {
    name: 'Pathao Courier',
    trackingUrlTemplate: 'https://merchant.pathao.com/tracking?consignment_id={trackingId}',
    defaultCharge: 90,
  },
  {
    name: 'RedX Delivery',
    trackingUrlTemplate: 'https://redx.com.bd/track-global-parcel/?trackingId={trackingId}',
    defaultCharge: 85,
  },
  {
    name: 'Sundarban Courier',
    trackingUrlTemplate: 'https://tracking.sundarbancourierltd.com/?id={trackingId}',
    defaultCharge: 110,
  },
  {
    name: 'eCourier',
    trackingUrlTemplate: 'https://ecourier.com.bd/tracking/?tracking_no={trackingId}',
    defaultCharge: 95,
  },
  {
    name: 'Paperfly',
    trackingUrlTemplate: 'https://paperfly.com.bd/track/{trackingId}',
    defaultCharge: 90,
  },
];

export const DEFAULT_SETTINGS_BASE: Omit<BusinessSettings, 'id' | 'ownerUid'> = {
  businessName: 'মধু কানন (Madhu Kanan)',
  tagline: 'খাঁটি ও প্রাকৃতিক মধুর বিশ্বস্ত ঠিকানা',
  phone: '01700-000000',
  email: 'support@madhukanan.com',
  address: 'সুন্দরবন ও দিনাজপুর মধু সংরক্ষণাগার, মিরপুর, ঢাকা, বাংলাদেশ',
  invoicePrefix: 'MK',
  defaultDeliveryInside: 60,
  defaultDeliveryOutside: 120,
  deductStockOnStatus: 'Order Confirmed',
  couriers: DEFAULT_COURIERS,
};

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const negative = safe < 0;
  const abs = Math.abs(Math.round(safe));
  return `${negative ? '-' : ''}৳ ${abs.toLocaleString('en-IN')}`;
}

export function formatBDDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatBDDateTime(value?: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  }
  if (!date || Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function todayISO(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function nowDateTimeLocal(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export function buildCourierTrackingUrl(
  courierName: string,
  trackingId: string,
  couriers: CourierConfig[]
): string | null {
  const trimmed = trackingId.trim();
  if (!trimmed) return null;
  const matched = couriers.find(
    (c) => c.name.toLowerCase() === courierName.trim().toLowerCase()
  );
  if (matched?.trackingUrlTemplate) {
    const candidate = matched.trackingUrlTemplate.replace(
      '{trackingId}',
      encodeURIComponent(trimmed)
    );
    if (candidate.startsWith('https://') || candidate.startsWith('http://')) {
      return candidate;
    }
  }
  return null;
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const escapeCell = (cell: string | number | boolean | null | undefined) => {
    const str = cell === null || cell === undefined ? '' : String(cell);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getOrderStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'New Order':
      return 'bg-sky-50 text-sky-700 border border-sky-200';
    case 'Order Confirmed':
      return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
    case 'Processing':
      return 'bg-amber-50 text-amber-800 border border-amber-200';
    case 'Ready for Courier':
      return 'bg-orange-50 text-orange-800 border border-orange-200';
    case 'Courier Dispatched':
      return 'bg-violet-50 text-violet-700 border border-violet-200';
    case 'In Transit':
      return 'bg-cyan-50 text-cyan-800 border border-cyan-200';
    case 'Delivered':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    case 'Cancelled':
      return 'bg-red-50 text-red-700 border border-red-200';
    case 'Returned':
      return 'bg-rose-50 text-rose-800 border border-rose-200';
  }
}

export function getPaymentStatusBadgeClass(status: PaymentStatus): string {
  switch (status) {
    case 'Paid':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    case 'Partially Paid':
      return 'bg-amber-50 text-amber-800 border border-amber-200';
    case 'Unpaid':
      return 'bg-red-50 text-red-700 border border-red-200';
    case 'Refunded':
      return 'bg-stone-100 text-stone-700 border border-stone-300';
  }
}

export function getCourierStatusBadgeClass(status: CourierStatus): string {
  switch (status) {
    case 'Pending Dispatch':
      return 'bg-stone-100 text-stone-700 border border-stone-300';
    case 'Dispatched':
      return 'bg-violet-50 text-violet-700 border border-violet-200';
    case 'In Transit':
      return 'bg-cyan-50 text-cyan-800 border border-cyan-200';
    case 'Delivered':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    case 'Delivery Failed':
      return 'bg-red-50 text-red-700 border border-red-200';
    case 'Returned':
      return 'bg-rose-50 text-rose-800 border border-rose-200';
  }
}
