import {
  Customer,
  CustomerWithMetrics,
  EXPENSE_CATEGORY_LIST,
  ExpenseCategory,
  ExpenseRecord,
  Order,
  ORDER_STATUS_LIST,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  todayISO,
} from '../types/erp';

export interface DashboardMetrics {
  totalOrders: number;
  todaysOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  cancelledOrders: number;
  totalSales: number;
  totalCollectedPayments: number;
  totalDue: number;
  totalDelivery: number;
  deliveredOrders: number;
  returnedOrders: number;
  totalExpenses: number;
  netProfit: number;
}

export interface CourierMetrics {
  totalSent: number;
  inTransit: number;
  delivered: number;
  failed: number;
  returned: number;
  totalCourierCharges: number;
  pendingCourierOrders: number;
}

export interface FinanceMetrics {
  productSales: number;
  deliveryIncome: number;
  totalSales: number;
  advancePayments: number;
  partialPayments: number;
  fullPayments: number;
  refundsTotal: number;
  totalPaymentsReceived: number;
  outstandingReceivables: number;
  totalProductCost: number;
  orderCourierCost: number;
  manualExpensesByCategory: Record<ExpenseCategory, number>;
  operatingExpensesTotal: number;
  totalCourierCost: number;
  totalExpenses: number;
  grossProfit: number;
  netProfit: number;
}

export function extractDateOnly(dateStr?: string): string {
  if (!dateStr) return '';
  return dateStr.slice(0, 10);
}

export function isWithinDateRange(
  dateStr: string,
  fromDate?: string,
  toDate?: string
): boolean {
  const d = extractDateOnly(dateStr);
  if (!d) return false;
  if (fromDate && d < fromDate) return false;
  if (toDate && d > toDate) return false;
  return true;
}

/**
 * Active sales orders exclude Cancelled and Returned orders.
 */
export function isActiveSalesOrder(order: Order): boolean {
  return order.orderStatus !== 'Cancelled' && order.orderStatus !== 'Returned';
}

export function computeFinanceMetrics(
  orders: Order[],
  payments: PaymentRecord[],
  expenses: ExpenseRecord[]
): FinanceMetrics {
  const activeOrders = orders.filter(isActiveSalesOrder);

  const productSales = activeOrders.reduce(
    (sum, o) => sum + Math.max(0, o.subtotal - o.discount),
    0
  );
  const deliveryIncome = activeOrders.reduce((sum, o) => sum + o.deliveryCharge, 0);
  const totalSales = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const outstandingReceivables = activeOrders.reduce((sum, o) => sum + o.dueAmount, 0);
  const totalProductCost = activeOrders.reduce((sum, o) => sum + o.productCostTotal, 0);

  // Payment collection strictly summed from the Payment Ledger (never double counted)
  let advancePayments = 0;
  let partialPayments = 0;
  let fullPayments = 0;
  let refundsTotal = 0;

  for (const p of payments) {
    if (p.paymentType === 'Advance') advancePayments += p.amount;
    else if (p.paymentType === 'Partial') partialPayments += p.amount;
    else if (p.paymentType === 'Full') fullPayments += p.amount;
    else if (p.paymentType === 'Refund') refundsTotal += p.amount;
  }

  const totalPaymentsReceived = Math.max(
    0,
    advancePayments + partialPayments + fullPayments - refundsTotal
  );

  // Courier cost from dispatched/delivered/returned orders
  const orderCourierCost = orders
    .filter((o) => o.orderStatus !== 'Cancelled' && o.courierCharge > 0)
    .reduce((sum, o) => sum + o.courierCharge, 0);

  const manualExpensesByCategory = {} as Record<ExpenseCategory, number>;
  for (const cat of EXPENSE_CATEGORY_LIST) {
    manualExpensesByCategory[cat] = 0;
  }
  for (const exp of expenses) {
    manualExpensesByCategory[exp.category] =
      (manualExpensesByCategory[exp.category] ?? 0) + exp.amount;
  }

  // Operating expenses exclude Product Purchase Cost & Courier Expense if we display them cleanly,
  // while totalExpenses sums all recorded manual expenses + order courier charges + COGS without overlap:
  // Product Cost = COGS from sold active orders; Manual Product Purchase Cost is tracked separately in expense ledger.
  // To avoid double-counting courier charges, orderCourierCost tracks per-order courier fees and manual Courier Expense tracks extra/unlinked courier bills.
  const totalCourierCost = orderCourierCost + manualExpensesByCategory['Courier Expense'];
  const operatingExpensesTotal =
    manualExpensesByCategory['Packaging Expense'] +
    manualExpensesByCategory['Advertising Expense'] +
    manualExpensesByCategory['Office Expense'] +
    manualExpensesByCategory['Other Expenses'] +
    manualExpensesByCategory['Product Purchase Cost'];

  const totalExpenses =
    totalProductCost + totalCourierCost + operatingExpensesTotal;

  const grossProfit = productSales - totalProductCost;
  const netProfit = totalSales - totalExpenses;

  return {
    productSales,
    deliveryIncome,
    totalSales,
    advancePayments,
    partialPayments,
    fullPayments,
    refundsTotal,
    totalPaymentsReceived,
    outstandingReceivables,
    totalProductCost,
    orderCourierCost,
    manualExpensesByCategory,
    operatingExpensesTotal,
    totalCourierCost,
    totalExpenses,
    grossProfit,
    netProfit,
  };
}

export function computeDashboardMetrics(
  orders: Order[],
  payments: PaymentRecord[],
  expenses: ExpenseRecord[]
): DashboardMetrics {
  const today = todayISO();
  const finance = computeFinanceMetrics(orders, payments, expenses);

  const totalOrders = orders.length;
  const todaysOrders = orders.filter((o) => extractDateOnly(o.orderDate) === today).length;
  const pendingOrders = orders.filter((o) =>
    ['New Order', 'Processing', 'Ready for Courier'].includes(o.orderStatus)
  ).length;
  const confirmedOrders = orders.filter((o) => o.orderStatus === 'Order Confirmed').length;
  const cancelledOrders = orders.filter((o) => o.orderStatus === 'Cancelled').length;
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;
  const returnedOrders = orders.filter((o) => o.orderStatus === 'Returned').length;
  const totalDelivery = orders.filter((o) =>
    ['Courier Dispatched', 'In Transit', 'Delivered'].includes(o.orderStatus)
  ).length;

  return {
    totalOrders,
    todaysOrders,
    pendingOrders,
    confirmedOrders,
    cancelledOrders,
    totalSales: finance.totalSales,
    totalCollectedPayments: finance.totalPaymentsReceived,
    totalDue: finance.outstandingReceivables,
    totalDelivery,
    deliveredOrders,
    returnedOrders,
    totalExpenses: finance.totalExpenses,
    netProfit: finance.netProfit,
  };
}

export function computeCourierMetrics(orders: Order[]): CourierMetrics {
  const withCourier = orders.filter(
    (o) =>
      o.courierName.trim().length > 0 ||
      ['Ready for Courier', 'Courier Dispatched', 'In Transit', 'Delivered', 'Returned'].includes(
        o.orderStatus
      )
  );

  const totalSent = withCourier.filter((o) =>
    ['Dispatched', 'In Transit', 'Delivered', 'Delivery Failed', 'Returned'].includes(
      o.courierStatus
    )
  ).length;
  const inTransit = withCourier.filter(
    (o) => o.courierStatus === 'In Transit' || o.courierStatus === 'Dispatched'
  ).length;
  const delivered = withCourier.filter((o) => o.courierStatus === 'Delivered').length;
  const failed = withCourier.filter((o) => o.courierStatus === 'Delivery Failed').length;
  const returned = withCourier.filter(
    (o) => o.courierStatus === 'Returned' || o.orderStatus === 'Returned'
  ).length;
  const pendingCourierOrders = orders.filter(
    (o) =>
      o.courierStatus === 'Pending Dispatch' &&
      !['Cancelled', 'Returned', 'Delivered'].includes(o.orderStatus)
  ).length;
  const totalCourierCharges = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((sum, o) => sum + o.courierCharge, 0);

  return {
    totalSent,
    inTransit,
    delivered,
    failed,
    returned,
    totalCourierCharges,
    pendingCourierOrders,
  };
}

export function computeCustomerMetrics(
  customers: Customer[],
  orders: Order[]
): CustomerWithMetrics[] {
  const byCustomer = new Map<string, Order[]>();
  for (const order of orders) {
    const list = byCustomer.get(order.customerId) ?? [];
    list.push(order);
    byCustomer.set(order.customerId, list);
  }

  return customers.map((customer) => {
    const custOrders = byCustomer.get(customer.id) ?? [];
    const active = custOrders.filter(isActiveSalesOrder);
    const totalPurchaseAmount = active.reduce((s, o) => s + o.totalAmount, 0);
    const totalPaid = active.reduce((s, o) => s + o.paidAmount, 0);
    const totalDue = active.reduce((s, o) => s + o.dueAmount, 0);
    const sortedDates = custOrders
      .map((o) => o.orderDate)
      .filter(Boolean)
      .sort()
      .reverse();

    return {
      ...customer,
      totalOrders: custOrders.length,
      totalPurchaseAmount,
      totalPaid,
      totalDue,
      lastOrderDate: sortedDates[0] ?? '',
    };
  });
}

export function buildSalesChartSeries(
  orders: Order[],
  payments: PaymentRecord[],
  expenses: ExpenseRecord[],
  granularity: 'daily' | 'weekly' | 'monthly' | 'yearly'
) {
  const buckets = new Map<
    string,
    { label: string; sales: number; collected: number; expenses: number; orders: number }
  >();

  const keyFor = (dateStr: string): string => {
    const d = extractDateOnly(dateStr);
    if (!d) return 'Unknown';
    if (granularity === 'daily') return d;
    if (granularity === 'monthly') return d.slice(0, 7);
    if (granularity === 'yearly') return d.slice(0, 4);
    // weekly: start of week (Monday)
    const dt = new Date(`${d}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return d;
    const day = dt.getDay();
    const diff = dt.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(dt.setDate(diff));
    const yyyy = monday.getFullYear();
    const mm = String(monday.getMonth() + 1).padStart(2, '0');
    const dd = String(monday.getDate()).padStart(2, '0');
    return `W ${yyyy}-${mm}-${dd}`;
  };

  const ensure = (key: string) => {
    if (!buckets.has(key)) {
      buckets.set(key, { label: key, sales: 0, collected: 0, expenses: 0, orders: 0 });
    }
    return buckets.get(key)!;
  };

  for (const o of orders) {
    if (!isActiveSalesOrder(o)) continue;
    const b = ensure(keyFor(o.orderDate));
    b.sales += o.totalAmount;
    b.expenses += o.productCostTotal + o.courierCharge;
    b.orders += 1;
  }

  for (const p of payments) {
    const b = ensure(keyFor(p.paymentDate));
    b.collected += p.paymentType === 'Refund' ? -p.amount : p.amount;
  }

  for (const e of expenses) {
    const b = ensure(keyFor(e.date));
    b.expenses += e.amount;
  }

  return Array.from(buckets.values()).sort((a, b) => a.label.localeCompare(b.label));
}

export function buildOrderStatusDistribution(orders: Order[]) {
  const counts = new Map<OrderStatus, { status: OrderStatus; count: number; amount: number }>();
  for (const s of ORDER_STATUS_LIST) {
    counts.set(s, { status: s, count: 0, amount: 0 });
  }
  for (const o of orders) {
    const entry = counts.get(o.orderStatus);
    if (entry) {
      entry.count += 1;
      entry.amount += o.totalAmount;
    }
  }
  return Array.from(counts.values());
}

export function buildPaymentMethodBreakdown(payments: PaymentRecord[]) {
  const map = new Map<PaymentMethod, { method: PaymentMethod; count: number; netAmount: number }>();
  for (const p of payments) {
    const curr = map.get(p.paymentMethod) ?? { method: p.paymentMethod, count: 0, netAmount: 0 };
    curr.count += 1;
    curr.netAmount += p.paymentType === 'Refund' ? -p.amount : p.amount;
    map.set(p.paymentMethod, curr);
  }
  return Array.from(map.values()).sort((a, b) => b.netAmount - a.netAmount);
}

export function buildProductSalesReport(orders: Order[]) {
  const map = new Map<
    string,
    {
      productId: string;
      productName: string;
      sku: string;
      unitsSold: number;
      revenue: number;
      cost: number;
      profit: number;
    }
  >();

  for (const o of orders) {
    if (!isActiveSalesOrder(o)) continue;
    for (const item of o.items) {
      const key = item.productId || item.sku || item.productName;
      const existing = map.get(key) ?? {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        unitsSold: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };
      const itemCost = item.purchaseCost * item.quantity;
      existing.unitsSold += item.quantity;
      existing.revenue += item.lineTotal;
      existing.cost += itemCost;
      existing.profit += item.lineTotal - itemCost;
      map.set(key, existing);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
}
