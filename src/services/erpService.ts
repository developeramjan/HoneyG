import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
  writeBatch,
  setDoc,
  deleteDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BusinessSettings,
  CourierStatus,
  Customer,
  DEFAULT_COURIERS,
  DEFAULT_SETTINGS_BASE,
  ExpenseCategory,
  ExpenseRecord,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PaymentType,
  Product,
  ProductStatus,
  nowDateTimeLocal,
  todayISO,
} from '../types/erp';

export const STOREFRONT_OWNER_UID = 'storefront_public';
export const BOOTSTRAPPED_ADMIN_EMAIL = 'itramjanislam@gmail.com';

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

export function derivePaymentStatus(
  totalAmount: number,
  paidAmount: number,
  hasRefundOnly = false
): PaymentStatus {
  if (hasRefundOnly && paidAmount <= 0) return 'Refunded';
  if (paidAmount <= 0) return 'Unpaid';
  if (paidAmount >= totalAmount && totalAmount > 0) return 'Paid';
  return 'Partially Paid';
}

const STOCK_ELIGIBLE_AFTER_CONFIRMED: OrderStatus[] = [
  'Order Confirmed',
  'Processing',
  'Ready for Courier',
  'Courier Dispatched',
  'In Transit',
  'Delivered',
];

const STOCK_ELIGIBLE_AFTER_PROCESSING: OrderStatus[] = [
  'Processing',
  'Ready for Courier',
  'Courier Dispatched',
  'In Transit',
  'Delivered',
];

export function shouldDeductStockForStatus(
  status: OrderStatus,
  rule: 'Order Confirmed' | 'Processing'
): boolean {
  return rule === 'Processing'
    ? STOCK_ELIGIBLE_AFTER_PROCESSING.includes(status)
    : STOCK_ELIGIBLE_AFTER_CONFIRMED.includes(status);
}

// =============================================================================
// Products CRUD
// =============================================================================
export interface ProductInput {
  name: string;
  sku: string;
  imageUrl: string;
  purchaseCost: number;
  sellingPrice: number;
  availableStock: number;
  stockSold: number;
  category: string;
  status: ProductStatus;
}

export async function saveProduct(
  ownerUid: string,
  input: ProductInput,
  existingProduct?: Product
): Promise<string> {
  const id = existingProduct?.id ?? generateId('prod');
  const ref = doc(db, 'products', id);
  try {
    if (existingProduct) {
      await updateDoc(ref, {
        name: input.name.trim().slice(0, 160),
        sku: input.sku.trim().slice(0, 64),
        imageUrl: input.imageUrl.trim().slice(0, 600),
        purchaseCost: Math.max(0, Number(input.purchaseCost) || 0),
        sellingPrice: Math.max(0, Number(input.sellingPrice) || 0),
        availableStock: Math.max(0, Number(input.availableStock) || 0),
        stockSold: Math.max(0, Number(input.stockSold) || 0),
        category: input.category.trim().slice(0, 80) || 'General',
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerUid,
        name: input.name.trim().slice(0, 160),
        sku: input.sku.trim().slice(0, 64),
        imageUrl: input.imageUrl.trim().slice(0, 600),
        purchaseCost: Math.max(0, Number(input.purchaseCost) || 0),
        sellingPrice: Math.max(0, Number(input.sellingPrice) || 0),
        availableStock: Math.max(0, Number(input.availableStock) || 0),
        stockSold: Math.max(0, Number(input.stockSold) || 0),
        category: input.category.trim().slice(0, 80) || 'General',
        status: input.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingProduct ? OperationType.UPDATE : OperationType.CREATE,
      `products/${id}`
    );
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

// =============================================================================
// Customers CRUD
// =============================================================================
export interface CustomerInput {
  name: string;
  phone: string;
  address: string;
  notes: string;
}

export async function saveCustomer(
  ownerUid: string,
  input: CustomerInput,
  existingCustomer?: Customer
): Promise<string> {
  const id = existingCustomer?.id ?? generateId('cust');
  const ref = doc(db, 'customers', id);
  try {
    if (existingCustomer) {
      await updateDoc(ref, {
        name: input.name.trim().slice(0, 140),
        phone: input.phone.trim().slice(0, 32),
        address: input.address.trim().slice(0, 400),
        notes: input.notes.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerUid,
        name: input.name.trim().slice(0, 140),
        phone: input.phone.trim().slice(0, 32),
        address: input.address.trim().slice(0, 400),
        notes: input.notes.trim().slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingCustomer ? OperationType.UPDATE : OperationType.CREATE,
      `customers/${id}`
    );
  }
}

export async function deleteCustomer(customerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'customers', customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `customers/${customerId}`);
  }
}

// =============================================================================
// Orders CRUD + Status Timeline + Inventory Sync
// =============================================================================
export interface CreateOrderInput {
  invoiceNumber: string;
  orderDate: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderItem[];
  discount: number;
  deliveryCharge: number;
  initialPaidAmount: number;
  paymentMethod: PaymentMethod;
  paymentTransactionId?: string;
  orderStatus: OrderStatus;
  courierName: string;
  trackingId: string;
  courierCharge: number;
  courierStatus: CourierStatus;
  dispatchDate: string;
  deliveryDate: string;
  deliveryNotes: string;
  notes: string;
}

export async function createOrder(
  ownerUid: string,
  changedBy: string,
  input: CreateOrderInput,
  products: Product[],
  deductRule: 'Order Confirmed' | 'Processing'
): Promise<string> {
  const orderId = generateId('ord');
  const batch = writeBatch(db);

  // Create customer if not referencing an existing customerId
  let customerId = input.customerId?.trim() || '';
  if (!customerId) {
    customerId = generateId('cust');
    batch.set(doc(db, 'customers', customerId), {
      ownerUid,
      name: input.customerName.trim().slice(0, 140),
      phone: input.customerPhone.trim().slice(0, 32),
      address: input.customerAddress.trim().slice(0, 400),
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const sanitizedItems = input.items.slice(0, 20).map((item) => ({
    ...item,
    quantity: Math.max(1, Number(item.quantity) || 1),
    unitPrice: Math.max(0, Number(item.unitPrice) || 0),
    purchaseCost: Math.max(0, Number(item.purchaseCost) || 0),
    lineTotal: Math.max(1, Number(item.quantity) || 1) * Math.max(0, Number(item.unitPrice) || 0),
  }));

  const subtotal = sanitizedItems.reduce((s, it) => s + it.lineTotal, 0);
  const productCostTotal = sanitizedItems.reduce(
    (s, it) => s + it.purchaseCost * it.quantity,
    0
  );
  const totalQuantity = sanitizedItems.reduce((s, it) => s + it.quantity, 0);
  const discount = Math.max(0, Number(input.discount) || 0);
  const deliveryCharge = Math.max(0, Number(input.deliveryCharge) || 0);
  const totalAmount = Math.max(0, subtotal - discount + deliveryCharge);
  const paidAmount = Math.min(totalAmount, Math.max(0, Number(input.initialPaidAmount) || 0));
  const dueAmount = Math.max(0, totalAmount - paidAmount);
  const paymentStatus = derivePaymentStatus(totalAmount, paidAmount);

  const productSummary = sanitizedItems
    .map((it) => `${it.productName} ×${it.quantity}`)
    .join(', ')
    .slice(0, 300);

  const deductNow = shouldDeductStockForStatus(input.orderStatus, deductRule);

  if (deductNow) {
    for (const item of sanitizedItems) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        const nextStock = Math.max(0, prod.availableStock - item.quantity);
        const nextSold = prod.stockSold + item.quantity;
        batch.update(doc(db, 'products', prod.id), {
          availableStock: nextStock,
          stockSold: nextSold,
          status: nextStock === 0 && prod.status === 'Active' ? 'Out of Stock' : prod.status,
          updatedAt: serverTimestamp(),
        });
      }
    }
  }

  batch.set(doc(db, 'orders', orderId), {
    ownerUid,
    invoiceNumber: input.invoiceNumber.trim().slice(0, 40),
    orderDate: input.orderDate.trim().slice(0, 40),
    customerId,
    customerName: input.customerName.trim().slice(0, 140),
    customerPhone: input.customerPhone.trim().slice(0, 32),
    customerAddress: input.customerAddress.trim().slice(0, 400),
    items: sanitizedItems,
    productSummary,
    totalQuantity,
    subtotal,
    discount,
    deliveryCharge,
    totalAmount,
    productCostTotal,
    paidAmount,
    dueAmount,
    paymentStatus,
    paymentMethod: input.paymentMethod,
    orderStatus: input.orderStatus,
    courierName: input.courierName.trim().slice(0, 80),
    trackingId: input.trackingId.trim().slice(0, 120),
    courierCharge: Math.max(0, Number(input.courierCharge) || 0),
    courierStatus: input.courierStatus,
    dispatchDate: input.dispatchDate.trim().slice(0, 40),
    deliveryDate: input.deliveryDate.trim().slice(0, 40),
    deliveryNotes: input.deliveryNotes.trim().slice(0, 400),
    notes: input.notes.trim().slice(0, 600),
    stockDeducted: deductNow,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Initial status timeline record
  const historyId = generateId('hist');
  batch.set(doc(db, 'orders', orderId, 'statusHistory', historyId), {
    ownerUid,
    orderId,
    status: input.orderStatus,
    note: input.notes.trim().slice(0, 400) || 'Order created in dashboard',
    changedBy: changedBy.slice(0, 140),
    changedAt: serverTimestamp(),
  });

  // Initial payment record if paidAmount > 0
  if (paidAmount > 0) {
    const payId = generateId('pay');
    const paymentType: PaymentType =
      paidAmount >= totalAmount ? 'Full' : 'Advance';
    batch.set(doc(db, 'payments', payId), {
      ownerUid,
      orderId,
      invoiceNumber: input.invoiceNumber.trim().slice(0, 40),
      customerId,
      customerName: input.customerName.trim().slice(0, 140),
      amount: paidAmount,
      paymentMethod: input.paymentMethod,
      paymentType,
      paymentDate: input.orderDate.slice(0, 10) || todayISO(),
      transactionId: (input.paymentTransactionId || '').trim().slice(0, 120),
      notes: 'Initial payment recorded with order creation',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export interface StorefrontOrderInput {
  packageId: 'pack500' | 'pack1kg' | 'pack2kg';
  packageName: string;
  quantity: number;
  unitPrice: number;
  deliveryLocation: 'inside' | 'outside';
  deliveryFee: number;
  paymentMethod: 'cod' | 'bkash' | 'nagad' | 'rocket';
  paymentSenderPhone?: string;
  paymentTrxId?: string;
  paymentSubmittedAmount?: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
}

const STOREFRONT_PACKAGE_META: Record<
  'pack500' | 'pack1kg' | 'pack2kg',
  { sku: string; purchaseCost: number }
> = {
  pack500: { sku: 'MK-KHL-500', purchaseCost: 380 },
  pack1kg: { sku: 'MK-SBN-1000', purchaseCost: 680 },
  pack2kg: { sku: 'MK-FAM-2000', purchaseCost: 1240 },
};

export async function createStorefrontOrder(
  input: StorefrontOrderInput
): Promise<{ orderId: string; invoiceNumber: string }> {
  const currentUser = auth.currentUser;
  const ownerUid =
    currentUser && currentUser.emailVerified
      ? currentUser.uid
      : STOREFRONT_OWNER_UID;

  const orderId = generateId('ord');
  const customerId = generateId('cust');
  const historyId = generateId('hist');
  const invoiceNumber = `MK-${Date.now().toString().slice(-6)}`;

  const qty = Math.max(1, Math.min(20, Math.floor(Number(input.quantity) || 1)));
  const unitPrice = Math.max(1, Number(input.unitPrice) || 0);
  const deliveryCharge = Math.max(0, Number(input.deliveryFee) || 0);
  const subtotal = qty * unitPrice;
  const totalAmount = subtotal + deliveryCharge;

  const pkgMeta = STOREFRONT_PACKAGE_META[input.packageId] ?? {
    sku: 'MK-ONLINE',
    purchaseCost: Math.round(unitPrice * 0.62),
  };

  const mappedPaymentMethod: PaymentMethod =
    input.paymentMethod === 'bkash'
      ? 'bKash'
      : input.paymentMethod === 'nagad'
        ? 'Nagad'
        : input.paymentMethod === 'rocket'
          ? 'Rocket'
          : 'Cash';

  const isMfs =
    input.paymentMethod === 'bkash' ||
    input.paymentMethod === 'nagad' ||
    input.paymentMethod === 'rocket';
  const cleanSender = (input.paymentSenderPhone ?? '')
    .replace(/[\s-]/g, '')
    .slice(0, 32);
  const cleanTrxId = (input.paymentTrxId ?? '').trim().toUpperCase().slice(0, 60);
  const submittedAmt = Math.max(
    0,
    Number(input.paymentSubmittedAmount) || (isMfs ? totalAmount : 0)
  );
  const mfsNote =
    isMfs && cleanTrxId
      ? ` | ${mappedPaymentMethod} TrxID: ${cleanTrxId} | Sender: ${cleanSender} | Claimed: ৳${submittedAmt} (Pending Verification)`
      : '';

  const cleanName = input.customerName.trim().slice(0, 140);
  const cleanPhone = input.customerPhone.replace(/[\s-]/g, '').slice(0, 32);
  const cleanAddress = input.customerAddress.trim().slice(0, 400);
  const cleanPkgName = input.packageName.trim().slice(0, 160);
  const locationLabel =
    input.deliveryLocation === 'outside' ? 'ঢাকার বাইরে' : 'ঢাকার ভিতরে';

  const items: OrderItem[] = [
    {
      productId: input.packageId,
      productName: cleanPkgName,
      sku: pkgMeta.sku,
      quantity: qty,
      unitPrice,
      purchaseCost: pkgMeta.purchaseCost,
      lineTotal: subtotal,
    },
  ];

  const batch = writeBatch(db);

  batch.set(doc(db, 'customers', customerId), {
    ownerUid,
    name: cleanName,
    phone: cleanPhone,
    address: cleanAddress,
    notes: `Online Storefront Customer (${locationLabel})`,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'orders', orderId), {
    ownerUid,
    invoiceNumber,
    orderDate: nowDateTimeLocal(),
    customerId,
    customerName: cleanName,
    customerPhone: cleanPhone,
    customerAddress: cleanAddress,
    items,
    productSummary: `${cleanPkgName} ×${qty}`.slice(0, 300),
    totalQuantity: qty,
    subtotal,
    discount: 0,
    deliveryCharge,
    totalAmount,
    productCostTotal: pkgMeta.purchaseCost * qty,
    paidAmount: 0,
    dueAmount: totalAmount,
    paymentStatus: 'Unpaid',
    paymentMethod: mappedPaymentMethod,
    orderStatus: 'New Order',
    courierName: '',
    trackingId: '',
    courierCharge: 0,
    courierStatus: 'Pending Dispatch',
    dispatchDate: '',
    deliveryDate: '',
    deliveryNotes: '',
    notes: `Online Storefront Order (${locationLabel}, ${mappedPaymentMethod})${mfsNote}`.slice(
      0,
      400
    ),
    stockDeducted: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'orders', orderId, 'statusHistory', historyId), {
    ownerUid,
    orderId,
    status: 'New Order',
    note: `Order placed from online storefront (${locationLabel})`,
    changedBy: cleanName,
    changedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { orderId, invoiceNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function updateOrder(
  existingOrder: Order,
  changedBy: string,
  input: Omit<CreateOrderInput, 'initialPaidAmount' | 'paymentTransactionId'>,
  products: Product[],
  deductRule: 'Order Confirmed' | 'Processing'
): Promise<void> {
  const batch = writeBatch(db);

  const sanitizedItems = input.items.slice(0, 20).map((item) => ({
    ...item,
    quantity: Math.max(1, Number(item.quantity) || 1),
    unitPrice: Math.max(0, Number(item.unitPrice) || 0),
    purchaseCost: Math.max(0, Number(item.purchaseCost) || 0),
    lineTotal: Math.max(1, Number(item.quantity) || 1) * Math.max(0, Number(item.unitPrice) || 0),
  }));

  const subtotal = sanitizedItems.reduce((s, it) => s + it.lineTotal, 0);
  const productCostTotal = sanitizedItems.reduce(
    (s, it) => s + it.purchaseCost * it.quantity,
    0
  );
  const totalQuantity = sanitizedItems.reduce((s, it) => s + it.quantity, 0);
  const discount = Math.max(0, Number(input.discount) || 0);
  const deliveryCharge = Math.max(0, Number(input.deliveryCharge) || 0);
  const totalAmount = Math.max(0, subtotal - discount + deliveryCharge);
  const paidAmount = existingOrder.paidAmount;
  const dueAmount = Math.max(0, totalAmount - paidAmount);
  const paymentStatus = derivePaymentStatus(
    totalAmount,
    paidAmount,
    existingOrder.paymentStatus === 'Refunded'
  );

  const productSummary = sanitizedItems
    .map((it) => `${it.productName} ×${it.quantity}`)
    .join(', ')
    .slice(0, 300);

  let nextStockDeducted = existingOrder.stockDeducted;
  const wantsDeduct = shouldDeductStockForStatus(input.orderStatus, deductRule);

  if (!existingOrder.stockDeducted && wantsDeduct) {
    for (const item of sanitizedItems) {
      const prod = products.find(
        (p) => p.id === item.productId || (Boolean(item.sku) && p.sku === item.sku)
      );
      if (prod) {
        const nextStock = Math.max(0, prod.availableStock - item.quantity);
        batch.update(doc(db, 'products', prod.id), {
          availableStock: nextStock,
          stockSold: prod.stockSold + item.quantity,
          status: nextStock === 0 && prod.status === 'Active' ? 'Out of Stock' : prod.status,
          updatedAt: serverTimestamp(),
        });
      }
    }
    nextStockDeducted = true;
  } else if (
    existingOrder.stockDeducted &&
    (input.orderStatus === 'Cancelled' || input.orderStatus === 'Returned')
  ) {
    for (const item of existingOrder.items) {
      const prod = products.find(
        (p) => p.id === item.productId || (Boolean(item.sku) && p.sku === item.sku)
      );
      if (prod) {
        const nextStock = prod.availableStock + item.quantity;
        batch.update(doc(db, 'products', prod.id), {
          availableStock: nextStock,
          stockSold: Math.max(0, prod.stockSold - item.quantity),
          status: nextStock > 0 && prod.status === 'Out of Stock' ? 'Active' : prod.status,
          updatedAt: serverTimestamp(),
        });
      }
    }
    nextStockDeducted = false;
  }

  batch.update(doc(db, 'orders', existingOrder.id), {
    orderDate: input.orderDate.trim().slice(0, 40),
    customerId: input.customerId || existingOrder.customerId,
    customerName: input.customerName.trim().slice(0, 140),
    customerPhone: input.customerPhone.trim().slice(0, 32),
    customerAddress: input.customerAddress.trim().slice(0, 400),
    items: sanitizedItems,
    productSummary,
    totalQuantity,
    subtotal,
    discount,
    deliveryCharge,
    totalAmount,
    productCostTotal,
    paidAmount,
    dueAmount,
    paymentStatus,
    paymentMethod: input.paymentMethod,
    orderStatus: input.orderStatus,
    courierName: input.courierName.trim().slice(0, 80),
    trackingId: input.trackingId.trim().slice(0, 120),
    courierCharge: Math.max(0, Number(input.courierCharge) || 0),
    courierStatus: input.courierStatus,
    dispatchDate: input.dispatchDate.trim().slice(0, 40),
    deliveryDate: input.deliveryDate.trim().slice(0, 40),
    deliveryNotes: input.deliveryNotes.trim().slice(0, 400),
    notes: input.notes.trim().slice(0, 600),
    stockDeducted: nextStockDeducted,
    updatedAt: serverTimestamp(),
  });

  if (input.orderStatus !== existingOrder.orderStatus) {
    const historyId = generateId('hist');
    batch.set(doc(db, 'orders', existingOrder.id, 'statusHistory', historyId), {
      ownerUid: existingOrder.ownerUid,
      orderId: existingOrder.id,
      status: input.orderStatus,
      note: `Status updated from ${existingOrder.orderStatus} to ${input.orderStatus}`,
      changedBy: changedBy.slice(0, 140),
      changedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${existingOrder.id}`);
  }
}

export async function updateOrderStatus(
  order: Order,
  newStatus: OrderStatus,
  note: string,
  changedBy: string,
  products: Product[],
  deductRule: 'Order Confirmed' | 'Processing'
): Promise<void> {
  const batch = writeBatch(db);
  let nextStockDeducted = order.stockDeducted;
  let nextCourierStatus: CourierStatus = order.courierStatus;
  let nextDeliveryDate = order.deliveryDate;

  if (newStatus === 'Courier Dispatched') nextCourierStatus = 'Dispatched';
  else if (newStatus === 'In Transit') nextCourierStatus = 'In Transit';
  else if (newStatus === 'Delivered') {
    nextCourierStatus = 'Delivered';
    if (!nextDeliveryDate) nextDeliveryDate = todayISO();
  } else if (newStatus === 'Returned') {
    nextCourierStatus = 'Returned';
  }

  const wantsDeduct = shouldDeductStockForStatus(newStatus, deductRule);
  if (!order.stockDeducted && wantsDeduct) {
    for (const item of order.items) {
      const prod = products.find(
        (p) => p.id === item.productId || (Boolean(item.sku) && p.sku === item.sku)
      );
      if (prod) {
        const nextStock = Math.max(0, prod.availableStock - item.quantity);
        batch.update(doc(db, 'products', prod.id), {
          availableStock: nextStock,
          stockSold: prod.stockSold + item.quantity,
          status: nextStock === 0 && prod.status === 'Active' ? 'Out of Stock' : prod.status,
          updatedAt: serverTimestamp(),
        });
      }
    }
    nextStockDeducted = true;
  } else if (
    order.stockDeducted &&
    (newStatus === 'Cancelled' || newStatus === 'Returned')
  ) {
    for (const item of order.items) {
      const prod = products.find(
        (p) => p.id === item.productId || (Boolean(item.sku) && p.sku === item.sku)
      );
      if (prod) {
        const nextStock = prod.availableStock + item.quantity;
        batch.update(doc(db, 'products', prod.id), {
          availableStock: nextStock,
          stockSold: Math.max(0, prod.stockSold - item.quantity),
          status: nextStock > 0 && prod.status === 'Out of Stock' ? 'Active' : prod.status,
          updatedAt: serverTimestamp(),
        });
      }
    }
    nextStockDeducted = false;
  }

  batch.update(doc(db, 'orders', order.id), {
    orderStatus: newStatus,
    stockDeducted: nextStockDeducted,
    courierStatus: nextCourierStatus,
    deliveryDate: nextDeliveryDate,
    updatedAt: serverTimestamp(),
  });

  const historyId = generateId('hist');
  batch.set(doc(db, 'orders', order.id, 'statusHistory', historyId), {
    ownerUid: order.ownerUid,
    orderId: order.id,
    status: newStatus,
    note: note.trim().slice(0, 400) || `Status changed to ${newStatus}`,
    changedBy: changedBy.slice(0, 140),
    changedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function updateOrderCourier(
  order: Order,
  payload: {
    courierName: string;
    trackingId: string;
    courierCharge: number;
    courierStatus: CourierStatus;
    dispatchDate: string;
    deliveryDate: string;
    deliveryNotes: string;
    syncOrderStatus?: boolean;
  },
  changedBy: string
): Promise<void> {
  const batch = writeBatch(db);

  let nextOrderStatus: OrderStatus = order.orderStatus;
  if (payload.syncOrderStatus) {
    if (payload.courierStatus === 'Dispatched') nextOrderStatus = 'Courier Dispatched';
    else if (payload.courierStatus === 'In Transit') nextOrderStatus = 'In Transit';
    else if (payload.courierStatus === 'Delivered') nextOrderStatus = 'Delivered';
    else if (payload.courierStatus === 'Returned') nextOrderStatus = 'Returned';
  }

  batch.update(doc(db, 'orders', order.id), {
    courierName: payload.courierName.trim().slice(0, 80),
    trackingId: payload.trackingId.trim().slice(0, 120),
    courierCharge: Math.max(0, Number(payload.courierCharge) || 0),
    courierStatus: payload.courierStatus,
    dispatchDate: payload.dispatchDate.trim().slice(0, 40),
    deliveryDate: payload.deliveryDate.trim().slice(0, 40),
    deliveryNotes: payload.deliveryNotes.trim().slice(0, 400),
    orderStatus: nextOrderStatus,
    updatedAt: serverTimestamp(),
  });

  if (nextOrderStatus !== order.orderStatus) {
    const historyId = generateId('hist');
    batch.set(doc(db, 'orders', order.id, 'statusHistory', historyId), {
      ownerUid: order.ownerUid,
      orderId: order.id,
      status: nextOrderStatus,
      note:
        payload.deliveryNotes.trim().slice(0, 400) ||
        `Courier ${payload.courierName} updated to ${payload.courierStatus}`,
      changedBy: changedBy.slice(0, 140),
      changedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function deleteOrder(
  order: Order,
  orderPayments: PaymentRecord[],
  products: Product[]
): Promise<void> {
  const batch = writeBatch(db);

  // Restore stock if previously deducted
  if (order.stockDeducted) {
    for (const item of order.items) {
      const prod = products.find(
        (p) => p.id === item.productId || (Boolean(item.sku) && p.sku === item.sku)
      );
      if (prod) {
        batch.update(doc(db, 'products', prod.id), {
          availableStock: prod.availableStock + item.quantity,
          stockSold: Math.max(0, prod.stockSold - item.quantity),
          updatedAt: serverTimestamp(),
        });
      }
    }
  }

  // Delete linked payments
  for (const p of orderPayments) {
    batch.delete(doc(db, 'payments', p.id));
  }

  // Delete statusHistory subcollection entries
  try {
    const histSnap = await getDocs(
      query(
        collection(db, 'orders', order.id, 'statusHistory'),
        where('ownerUid', '==', order.ownerUid)
      )
    );
    histSnap.forEach((hDoc) => {
      batch.delete(hDoc.ref);
    });
  } catch {
    // proceed to delete parent order
  }

  batch.delete(doc(db, 'orders', order.id));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${order.id}`);
  }
}

// =============================================================================
// Payments Ledger (Atomic Sync with Parent Order)
// =============================================================================
export interface RecordPaymentInput {
  amount: number;
  paymentMethod: PaymentMethod;
  paymentType: PaymentType;
  paymentDate: string;
  transactionId: string;
  notes: string;
}

export async function recordPaymentForOrder(
  order: Order,
  existingOrderPayments: PaymentRecord[],
  input: RecordPaymentInput
): Promise<string> {
  const payId = generateId('pay');
  const amount = Math.max(0.01, Number(input.amount) || 0);
  const batch = writeBatch(db);

  const paymentOwnerUid = auth.currentUser?.uid ?? order.ownerUid;

  batch.set(doc(db, 'payments', payId), {
    ownerUid: paymentOwnerUid,
    orderId: order.id,
    invoiceNumber: order.invoiceNumber,
    customerId: order.customerId,
    customerName: order.customerName,
    amount,
    paymentMethod: input.paymentMethod,
    paymentType: input.paymentType,
    paymentDate: input.paymentDate.trim().slice(0, 40) || todayISO(),
    transactionId: input.transactionId.trim().slice(0, 120),
    notes: input.notes.trim().slice(0, 400),
    createdAt: serverTimestamp(),
  });

  // Recalculate net paid across all payments for this order (zero double-counting!)
  let netPaid = existingOrderPayments.reduce(
    (sum, p) => sum + (p.paymentType === 'Refund' ? -p.amount : p.amount),
    0
  );
  netPaid += input.paymentType === 'Refund' ? -amount : amount;
  const clampedPaid = Math.max(0, netPaid);
  const dueAmount = Math.max(0, order.totalAmount - clampedPaid);
  const hasRefund =
    input.paymentType === 'Refund' ||
    existingOrderPayments.some((p) => p.paymentType === 'Refund');
  const paymentStatus = derivePaymentStatus(
    order.totalAmount,
    clampedPaid,
    hasRefund
  );

  batch.update(doc(db, 'orders', order.id), {
    paidAmount: clampedPaid,
    dueAmount,
    paymentStatus,
    paymentMethod: input.paymentMethod,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return payId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${payId}`);
  }
}

export async function deletePaymentRecord(
  payment: PaymentRecord,
  parentOrder: Order | undefined,
  allOrderPayments: PaymentRecord[]
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'payments', payment.id));

  if (parentOrder) {
    const remaining = allOrderPayments.filter((p) => p.id !== payment.id);
    const netPaid = Math.max(
      0,
      remaining.reduce(
        (sum, p) => sum + (p.paymentType === 'Refund' ? -p.amount : p.amount),
        0
      )
    );
    const dueAmount = Math.max(0, parentOrder.totalAmount - netPaid);
    const hasRefund = remaining.some((p) => p.paymentType === 'Refund');
    const paymentStatus = derivePaymentStatus(
      parentOrder.totalAmount,
      netPaid,
      hasRefund
    );

    batch.update(doc(db, 'orders', parentOrder.id), {
      paidAmount: netPaid,
      dueAmount,
      paymentStatus,
      paymentMethod: parentOrder.paymentMethod,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `payments/${payment.id}`);
  }
}

// =============================================================================
// Expenses CRUD
// =============================================================================
export interface ExpenseInput {
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  notes: string;
  receiptUrl: string;
}

export async function saveExpense(
  ownerUid: string,
  input: ExpenseInput,
  existingExpense?: ExpenseRecord
): Promise<string> {
  const id = existingExpense?.id ?? generateId('exp');
  const ref = doc(db, 'expenses', id);
  try {
    if (existingExpense) {
      await updateDoc(ref, {
        title: input.title.trim().slice(0, 160),
        category: input.category,
        amount: Math.max(1, Number(input.amount) || 0),
        date: input.date.trim().slice(0, 40) || todayISO(),
        paymentMethod: input.paymentMethod,
        notes: input.notes.trim().slice(0, 500),
        receiptUrl: input.receiptUrl.trim().slice(0, 600),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerUid,
        title: input.title.trim().slice(0, 160),
        category: input.category,
        amount: Math.max(1, Number(input.amount) || 0),
        date: input.date.trim().slice(0, 40) || todayISO(),
        paymentMethod: input.paymentMethod,
        notes: input.notes.trim().slice(0, 500),
        receiptUrl: input.receiptUrl.trim().slice(0, 600),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingExpense ? OperationType.UPDATE : OperationType.CREATE,
      `expenses/${id}`
    );
  }
}

export async function deleteExpense(expenseId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `expenses/${expenseId}`);
  }
}

// =============================================================================
// Settings CRUD
// =============================================================================
export async function saveBusinessSettings(
  ownerUid: string,
  settings: Omit<BusinessSettings, 'id' | 'ownerUid' | 'updatedAt'>
): Promise<void> {
  const docId = `biz_${ownerUid}`;
  try {
    await setDoc(doc(db, 'settings', docId), {
      ownerUid,
      businessName: settings.businessName.trim().slice(0, 120) || DEFAULT_SETTINGS_BASE.businessName,
      tagline: settings.tagline.trim().slice(0, 200),
      phone: settings.phone.trim().slice(0, 40),
      email: settings.email.trim().slice(0, 160),
      address: settings.address.trim().slice(0, 300),
      invoicePrefix: settings.invoicePrefix.trim().slice(0, 16) || 'MK',
      defaultDeliveryInside: Math.max(0, Number(settings.defaultDeliveryInside) || 0),
      defaultDeliveryOutside: Math.max(0, Number(settings.defaultDeliveryOutside) || 0),
      deductStockOnStatus: settings.deductStockOnStatus,
      couriers: settings.couriers.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `settings/${docId}`);
  }
}

// =============================================================================
// One-Click Real Database Seeder (writes real persistent Firestore documents)
// =============================================================================
export async function seedInitialBusinessData(
  ownerUid: string,
  changedBy: string
): Promise<void> {
  const batch = writeBatch(db);
  const daysAgo = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  // 1. Settings
  batch.set(doc(db, 'settings', `biz_${ownerUid}`), {
    ownerUid,
    ...DEFAULT_SETTINGS_BASE,
    couriers: DEFAULT_COURIERS,
    updatedAt: serverTimestamp(),
  });

  // 2. Products
  const prodIds = {
    khalisha500: generateId('prod'),
    sundarban1kg: generateId('prod'),
    family2kg: generateId('prod'),
    mustard1kg: generateId('prod'),
  };

  const seedProducts = [
    {
      id: prodIds.khalisha500,
      name: 'স্পেশাল খলিশা ফুলের মধু (৫০০ গ্রাম)',
      sku: 'MK-KHL-500',
      imageUrl: './src/assets/images/hero_sundarban_honey_jar_1796013278937.jpg',
      purchaseCost: 380,
      sellingPrice: 650,
      availableStock: 42,
      stockSold: 18,
      category: 'Sundarban Honey',
      status: 'Active' as ProductStatus,
    },
    {
      id: prodIds.sundarban1kg,
      name: 'প্রিমিয়াম সুন্দরবন বুনো মধু (১ কেজি)',
      sku: 'MK-SBN-1000',
      imageUrl: './src/assets/images/hero_sundarban_honey_jar_1796013278937.jpg',
      purchaseCost: 680,
      sellingPrice: 1150,
      availableStock: 65,
      stockSold: 34,
      category: 'Sundarban Honey',
      status: 'Active' as ProductStatus,
    },
    {
      id: prodIds.family2kg,
      name: 'পারিবারিক স্বাস্থ্য প্যাক (২ কেজি কম্বো)',
      sku: 'MK-FAM-2000',
      imageUrl: './src/assets/images/product_family_honey_combo_1796013859929.jpg',
      purchaseCost: 1240,
      sellingPrice: 2150,
      availableStock: 28,
      stockSold: 16,
      category: 'Family Combo',
      status: 'Active' as ProductStatus,
    },
    {
      id: prodIds.mustard1kg,
      name: 'খাঁটি সরিষা ফুলের কাঁচা মধু (১ কেজি)',
      sku: 'MK-MST-1000',
      imageUrl: './src/assets/images/product_mustard_honey_jar_1796013859825.jpg',
      purchaseCost: 520,
      sellingPrice: 920,
      availableStock: 35,
      stockSold: 22,
      category: 'Flower Honey',
      status: 'Active' as ProductStatus,
    },
  ];

  for (const p of seedProducts) {
    batch.set(doc(db, 'products', p.id), {
      ownerUid,
      name: p.name,
      sku: p.sku,
      imageUrl: p.imageUrl,
      purchaseCost: p.purchaseCost,
      sellingPrice: p.sellingPrice,
      availableStock: p.availableStock,
      stockSold: p.stockSold,
      category: p.category,
      status: p.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 3. Customers
  const custIds = {
    tanvir: generateId('cust'),
    sumi: generateId('cust'),
    rashed: generateId('cust'),
    farhana: generateId('cust'),
    mahmud: generateId('cust'),
    nusrat: generateId('cust'),
  };

  const seedCustomers = [
    {
      id: custIds.tanvir,
      name: 'তানভীর আহমেদ',
      phone: '01712-458921',
      address: 'বাড়ি ১৪, রোড ৭, সেক্টর ১০, উত্তরা, ঢাকা',
      notes: 'Regular repeat buyer',
    },
    {
      id: custIds.sumi,
      name: 'সুমি আক্তার',
      phone: '01819-332014',
      address: 'জিইসি মোড়, নাসিরাবাদ, চট্টগ্রাম',
      notes: 'Prefers Steadfast delivery',
    },
    {
      id: custIds.rashed,
      name: 'রাশেদুল হক',
      phone: '01911-776542',
      address: 'ব্লক সি, উপশহর, সিলেট',
      notes: 'Evening delivery preferred',
    },
    {
      id: custIds.farhana,
      name: 'ফারহানা ইয়াসমিন',
      phone: '01675-884120',
      address: 'বাড়ি ২২, ধানমন্ডি ৯/এ, ঢাকা',
      notes: 'Corporate gift buyer',
    },
    {
      id: custIds.mahmud,
      name: 'মাহমুদুল হাসান',
      phone: '01755-609118',
      address: 'সাহেব বাজার, বোয়ালিয়া, রাজশাহী',
      notes: '',
    },
    {
      id: custIds.nusrat,
      name: 'নুসরাত জাহান',
      phone: '01844-219033',
      address: 'সোনাডাঙ্গা আবাসিক এলাকা, খুলনা',
      notes: 'Call before delivery',
    },
  ];

  for (const c of seedCustomers) {
    batch.set(doc(db, 'customers', c.id), {
      ownerUid,
      name: c.name,
      phone: c.phone,
      address: c.address,
      notes: c.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 4. Orders + StatusHistory + Payments
  const seedOrders: {
    invoiceNumber: string;
    dateOffset: number;
    customer: (typeof seedCustomers)[number];
    items: OrderItem[];
    discount: number;
    deliveryCharge: number;
    paidAmount: number;
    paymentMethod: PaymentMethod;
    paymentType?: PaymentType;
    txId?: string;
    orderStatus: OrderStatus;
    courierName: string;
    trackingId: string;
    courierCharge: number;
    courierStatus: CourierStatus;
    stockDeducted: boolean;
    notes: string;
  }[] = [
    {
      invoiceNumber: 'MK-1041',
      dateOffset: 0,
      customer: seedCustomers[0],
      items: [
        {
          productId: prodIds.sundarban1kg,
          productName: seedProducts[1].name,
          sku: seedProducts[1].sku,
          quantity: 2,
          unitPrice: 1150,
          purchaseCost: 680,
          lineTotal: 2300,
        },
      ],
      discount: 100,
      deliveryCharge: 0,
      paidAmount: 500,
      paymentMethod: 'bKash',
      paymentType: 'Advance',
      txId: 'BKX928174K',
      orderStatus: 'New Order',
      courierName: '',
      trackingId: '',
      courierCharge: 0,
      courierStatus: 'Pending Dispatch',
      stockDeducted: false,
      notes: 'Customer paid 500 BDT advance via bKash',
    },
    {
      invoiceNumber: 'MK-1040',
      dateOffset: 0,
      customer: seedCustomers[3],
      items: [
        {
          productId: prodIds.family2kg,
          productName: seedProducts[2].name,
          sku: seedProducts[2].sku,
          quantity: 2,
          unitPrice: 2150,
          purchaseCost: 1240,
          lineTotal: 4300,
        },
      ],
      discount: 150,
      deliveryCharge: 0,
      paidAmount: 4150,
      paymentMethod: 'Nagad',
      paymentType: 'Full',
      txId: 'NGD771029M',
      orderStatus: 'Order Confirmed',
      courierName: 'Pathao Courier',
      trackingId: 'PTH-889210',
      courierCharge: 90,
      courierStatus: 'Pending Dispatch',
      stockDeducted: true,
      notes: 'Include wooden honey dipper gift',
    },
    {
      invoiceNumber: 'MK-1039',
      dateOffset: 1,
      customer: seedCustomers[1],
      items: [
        {
          productId: prodIds.family2kg,
          productName: seedProducts[2].name,
          sku: seedProducts[2].sku,
          quantity: 1,
          unitPrice: 2150,
          purchaseCost: 1240,
          lineTotal: 2150,
        },
      ],
      discount: 0,
      deliveryCharge: 0,
      paidAmount: 1000,
      paymentMethod: 'bKash',
      paymentType: 'Partial',
      txId: 'BKX774120P',
      orderStatus: 'In Transit',
      courierName: 'Steadfast Courier',
      trackingId: 'SF-4092817',
      courierCharge: 110,
      courierStatus: 'In Transit',
      stockDeducted: true,
      notes: 'Remaining 1150 COD',
    },
    {
      invoiceNumber: 'MK-1038',
      dateOffset: 2,
      customer: seedCustomers[2],
      items: [
        {
          productId: prodIds.khalisha500,
          productName: seedProducts[0].name,
          sku: seedProducts[0].sku,
          quantity: 1,
          unitPrice: 650,
          purchaseCost: 380,
          lineTotal: 650,
        },
        {
          productId: prodIds.mustard1kg,
          productName: seedProducts[3].name,
          sku: seedProducts[3].sku,
          quantity: 1,
          unitPrice: 920,
          purchaseCost: 520,
          lineTotal: 920,
        },
      ],
      discount: 70,
      deliveryCharge: 120,
      paidAmount: 0,
      paymentMethod: 'Cash',
      orderStatus: 'Courier Dispatched',
      courierName: 'RedX Delivery',
      trackingId: 'RDX-551920',
      courierCharge: 110,
      courierStatus: 'Dispatched',
      stockDeducted: true,
      notes: 'Full COD parcel',
    },
    {
      invoiceNumber: 'MK-1037',
      dateOffset: 3,
      customer: seedCustomers[0],
      items: [
        {
          productId: prodIds.sundarban1kg,
          productName: seedProducts[1].name,
          sku: seedProducts[1].sku,
          quantity: 3,
          unitPrice: 1150,
          purchaseCost: 680,
          lineTotal: 3450,
        },
      ],
      discount: 150,
      deliveryCharge: 0,
      paidAmount: 3300,
      paymentMethod: 'Bank Transfer',
      paymentType: 'Full',
      txId: 'EFT-992817',
      orderStatus: 'Delivered',
      courierName: 'Steadfast Courier',
      trackingId: 'SF-3981122',
      courierCharge: 80,
      courierStatus: 'Delivered',
      stockDeducted: true,
      notes: 'Delivered on time, 5-star feedback',
    },
    {
      invoiceNumber: 'MK-1036',
      dateOffset: 4,
      customer: seedCustomers[4],
      items: [
        {
          productId: prodIds.mustard1kg,
          productName: seedProducts[3].name,
          sku: seedProducts[3].sku,
          quantity: 2,
          unitPrice: 920,
          purchaseCost: 520,
          lineTotal: 1840,
        },
      ],
      discount: 40,
      deliveryCharge: 120,
      paidAmount: 1920,
      paymentMethod: 'Rocket',
      paymentType: 'Full',
      txId: 'RKT-601928',
      orderStatus: 'Delivered',
      courierName: 'Sundarban Courier',
      trackingId: 'SC-782190',
      courierCharge: 120,
      courierStatus: 'Delivered',
      stockDeducted: true,
      notes: 'Delivered and settled',
    },
    {
      invoiceNumber: 'MK-1035',
      dateOffset: 6,
      customer: seedCustomers[5],
      items: [
        {
          productId: prodIds.khalisha500,
          productName: seedProducts[0].name,
          sku: seedProducts[0].sku,
          quantity: 2,
          unitPrice: 650,
          purchaseCost: 380,
          lineTotal: 1300,
        },
      ],
      discount: 0,
      deliveryCharge: 120,
      paidAmount: 0,
      paymentMethod: 'Cash',
      orderStatus: 'Returned',
      courierName: 'Pathao Courier',
      trackingId: 'PTH-772104',
      courierCharge: 110,
      courierStatus: 'Returned',
      stockDeducted: false,
      notes: 'Customer unreachable after 3 delivery attempts',
    },
    {
      invoiceNumber: 'MK-1034',
      dateOffset: 8,
      customer: seedCustomers[1],
      items: [
        {
          productId: prodIds.sundarban1kg,
          productName: seedProducts[1].name,
          sku: seedProducts[1].sku,
          quantity: 1,
          unitPrice: 1150,
          purchaseCost: 680,
          lineTotal: 1150,
        },
      ],
      discount: 0,
      deliveryCharge: 0,
      paidAmount: 0,
      paymentMethod: 'Cash',
      orderStatus: 'Cancelled',
      courierName: '',
      trackingId: '',
      courierCharge: 0,
      courierStatus: 'Pending Dispatch',
      stockDeducted: false,
      notes: 'Customer requested cancellation before dispatch',
    },
  ];

  for (const so of seedOrders) {
    const orderId = generateId('ord');
    const orderDateStr = `${daysAgo(so.dateOffset)}T11:30`;
    const subtotal = so.items.reduce((s, it) => s + it.lineTotal, 0);
    const productCostTotal = so.items.reduce((s, it) => s + it.purchaseCost * it.quantity, 0);
    const totalQuantity = so.items.reduce((s, it) => s + it.quantity, 0);
    const totalAmount = Math.max(0, subtotal - so.discount + so.deliveryCharge);
    const dueAmount = Math.max(0, totalAmount - so.paidAmount);
    const paymentStatus = derivePaymentStatus(totalAmount, so.paidAmount);

    batch.set(doc(db, 'orders', orderId), {
      ownerUid,
      invoiceNumber: so.invoiceNumber,
      orderDate: orderDateStr,
      customerId: so.customer.id,
      customerName: so.customer.name,
      customerPhone: so.customer.phone,
      customerAddress: so.customer.address,
      items: so.items,
      productSummary: so.items.map((it) => `${it.productName} ×${it.quantity}`).join(', '),
      totalQuantity,
      subtotal,
      discount: so.discount,
      deliveryCharge: so.deliveryCharge,
      totalAmount,
      productCostTotal,
      paidAmount: so.paidAmount,
      dueAmount,
      paymentStatus,
      paymentMethod: so.paymentMethod,
      orderStatus: so.orderStatus,
      courierName: so.courierName,
      trackingId: so.trackingId,
      courierCharge: so.courierCharge,
      courierStatus: so.courierStatus,
      dispatchDate: so.courierStatus !== 'Pending Dispatch' ? daysAgo(so.dateOffset) : '',
      deliveryDate: so.courierStatus === 'Delivered' ? daysAgo(Math.max(0, so.dateOffset - 1)) : '',
      deliveryNotes: so.notes,
      notes: so.notes,
      stockDeducted: so.stockDeducted,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const histId = generateId('hist');
    batch.set(doc(db, 'orders', orderId, 'statusHistory', histId), {
      ownerUid,
      orderId,
      status: so.orderStatus,
      note: so.notes || `Order recorded as ${so.orderStatus}`,
      changedBy,
      changedAt: serverTimestamp(),
    });

    if (so.paidAmount > 0 && so.paymentType) {
      const payId = generateId('pay');
      batch.set(doc(db, 'payments', payId), {
        ownerUid,
        orderId,
        invoiceNumber: so.invoiceNumber,
        customerId: so.customer.id,
        customerName: so.customer.name,
        amount: so.paidAmount,
        paymentMethod: so.paymentMethod,
        paymentType: so.paymentType,
        paymentDate: daysAgo(so.dateOffset),
        transactionId: so.txId ?? '',
        notes: `${so.paymentType} payment via ${so.paymentMethod}`,
        createdAt: serverTimestamp(),
      });
    }
  }

  // 5. Expenses
  const seedExpenses: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    dateOffset: number;
    paymentMethod: PaymentMethod;
    notes: string;
  }[] = [
    {
      title: 'Facebook & Instagram Boost Campaign',
      category: 'Advertising Expense',
      amount: 1850,
      dateOffset: 1,
      paymentMethod: 'Card',
      notes: 'Weekly honey lead generation ads',
    },
    {
      title: 'Food-Grade Glass Jars & Bubble Wrap (100 pcs)',
      category: 'Packaging Expense',
      amount: 1400,
      dateOffset: 2,
      paymentMethod: 'Cash',
      notes: 'Chawkbazar packaging supplier',
    },
    {
      title: 'Office Electricity & Fiber Internet Bill',
      category: 'Office Expense',
      amount: 950,
      dateOffset: 4,
      paymentMethod: 'bKash',
      notes: 'Monthly office utility bill',
    },
    {
      title: 'Wooden Honey Dipper Spoons (50 pcs)',
      category: 'Other Expenses',
      amount: 650,
      dateOffset: 5,
      paymentMethod: 'Nagad',
      notes: 'Complimentary gifts for 2kg family pack',
    },
    {
      title: 'Return Parcel Reverse Logistics Fee',
      category: 'Courier Expense',
      amount: 220,
      dateOffset: 6,
      paymentMethod: 'Cash',
      notes: 'Extra hub pickup & return handling',
    },
  ];

  for (const exp of seedExpenses) {
    const expId = generateId('exp');
    batch.set(doc(db, 'expenses', expId), {
      ownerUid,
      title: exp.title,
      category: exp.category,
      amount: exp.amount,
      date: daysAgo(exp.dateOffset),
      paymentMethod: exp.paymentMethod,
      notes: exp.notes,
      receiptUrl: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialBusinessData');
  }
}
