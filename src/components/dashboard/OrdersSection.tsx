import { useEffect, useMemo, useState } from 'react';
import {
  CourierConfig,
  ORDER_STATUS_LIST,
  Order,
  OrderQuickFilter,
  OrderStatus,
  PAYMENT_STATUS_LIST,
  PaymentStatus,
  buildCourierTrackingUrl,
  exportToCSV,
  formatBDDate,
  formatBDT,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
  todayISO,
} from '../../types/erp';
import { extractDateOnly } from '../../utils/financeCalc';

interface OrdersSectionProps {
  orders: Order[];
  couriers: CourierConfig[];
  initialFilter?: OrderQuickFilter;
  onClearInitialFilter: () => void;
  onCreateOrder: () => void;
  onViewOrder: (order: Order) => void;
  onEditOrder: (order: Order) => void;
  onUpdateStatus: (order: Order) => void;
  onRecordPayment: (order: Order) => void;
  onEditCourier: (order: Order) => void;
  onPrintInvoice: (order: Order) => void;
  onDeleteOrder: (order: Order) => void;
}

type SortKey = 'orderDate' | 'invoiceNumber' | 'totalAmount' | 'paidAmount' | 'dueAmount';

const PAGE_SIZE = 10;

export function OrdersSection({
  orders,
  couriers,
  initialFilter,
  onClearInitialFilter,
  onCreateOrder,
  onViewOrder,
  onEditOrder,
  onUpdateStatus,
  onRecordPayment,
  onEditCourier,
  onPrintInvoice,
  onDeleteOrder,
}: OrdersSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<string>('ALL');
  const [courierFilter, setCourierFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('orderDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!initialFilter) return;
    if (initialFilter.status) setStatusFilter(initialFilter.status);
    else setStatusFilter('ALL');

    if (initialFilter.paymentStatus) setPaymentFilter(initialFilter.paymentStatus);
    else setPaymentFilter('ALL');

    if (initialFilter.todayOnly) {
      const t = todayISO();
      setDateFrom(t);
      setDateTo(t);
    } else {
      setDateFrom('');
      setDateTo('');
    }
    setPage(1);
    onClearInitialFilter();
  }, [initialFilter, onClearInitialFilter]);

  const courierNames = useMemo(() => {
    const set = new Set<string>(couriers.map((c) => c.name));
    orders.forEach((o) => {
      if (o.courierName) set.add(o.courierName);
    });
    return Array.from(set).sort();
  }, [orders, couriers]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (q) {
        const hay = `${o.invoiceNumber} ${o.customerName} ${o.customerPhone} ${o.productSummary} ${o.trackingId} ${o.courierName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (statusFilter === 'PENDING_GROUP') {
        if (!['New Order', 'Processing', 'Ready for Courier'].includes(o.orderStatus)) {
          return false;
        }
      } else if (statusFilter !== 'ALL' && o.orderStatus !== (statusFilter as OrderStatus)) {
        return false;
      }

      if (paymentFilter === 'HAS_DUE') {
        if (o.dueAmount <= 0 || o.orderStatus === 'Cancelled' || o.orderStatus === 'Returned') {
          return false;
        }
      } else if (
        paymentFilter !== 'ALL' &&
        o.paymentStatus !== (paymentFilter as PaymentStatus)
      ) {
        return false;
      }

      if (courierFilter !== 'ALL') {
        if (courierFilter === 'UNASSIGNED') {
          if (o.courierName.trim() !== '') return false;
        } else if (o.courierName !== courierFilter) {
          return false;
        }
      }

      const d = extractDateOnly(o.orderDate);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'orderDate') cmp = a.orderDate.localeCompare(b.orderDate);
      else if (sortKey === 'invoiceNumber') cmp = a.invoiceNumber.localeCompare(b.invoiceNumber);
      else cmp = a[sortKey] - b[sortKey];
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [orders, search, statusFilter, paymentFilter, courierFilter, dateFrom, dateTo, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageOrders = filteredOrders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPaymentFilter('ALL');
    setCourierFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleExportCSV = () => {
    exportToCSV(
      `orders-export-${todayISO()}.csv`,
      [
        'Order ID',
        'Date',
        'Customer Name',
        'Phone',
        'Address',
        'Products',
        'Subtotal (BDT)',
        'Discount (BDT)',
        'Delivery Charge (BDT)',
        'Total Amount (BDT)',
        'Paid Amount (BDT)',
        'Due Amount (BDT)',
        'Payment Status',
        'Payment Method',
        'Order Status',
        'Courier Name',
        'Tracking ID',
        'Courier Status',
        'Notes',
      ],
      filteredOrders.map((o) => [
        o.invoiceNumber,
        o.orderDate,
        o.customerName,
        o.customerPhone,
        o.customerAddress,
        o.productSummary,
        o.subtotal,
        o.discount,
        o.deliveryCharge,
        o.totalAmount,
        o.paidAmount,
        o.dueAmount,
        o.paymentStatus,
        o.paymentMethod,
        o.orderStatus,
        o.courierName,
        o.trackingId,
        o.courierStatus,
        o.notes,
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search invoice, customer, phone, product, tracking..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-base">download</span>
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={onCreateOrder}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-base">add</span>
              <span>Create Order</span>
            </button>
          </div>
        </div>

        {/* Multi-Filters Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by order status"
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="ALL">All Order Statuses</option>
            <option value="PENDING_GROUP">Pending Group (New/Proc/Ready)</option>
            {ORDER_STATUS_LIST.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by payment status"
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="HAS_DUE">Outstanding Due (&gt; ৳0)</option>
            {PAYMENT_STATUS_LIST.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={courierFilter}
            onChange={(e) => {
              setCourierFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by courier"
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="ALL">All Couriers</option>
            <option value="UNASSIGNED">Unassigned Courier</option>
            {courierNames.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />

          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Main 13-Column Order Table */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('invoiceNumber')}
                    className="inline-flex items-center gap-1 hover:text-primary cursor-pointer"
                  >
                    Order ID
                    <span className="material-symbols-outlined text-sm">unfold_more</span>
                  </button>
                </th>
                <th className="py-3 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('orderDate')}
                    className="inline-flex items-center gap-1 hover:text-primary cursor-pointer"
                  >
                    Date
                    <span className="material-symbols-outlined text-sm">unfold_more</span>
                  </button>
                </th>
                <th className="py-3 px-3 whitespace-nowrap">Customer</th>
                <th className="py-3 px-3 whitespace-nowrap">Phone</th>
                <th className="py-3 px-3 whitespace-nowrap">Product</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('totalAmount')}
                    className="inline-flex items-center gap-1 hover:text-primary cursor-pointer"
                  >
                    Amount
                    <span className="material-symbols-outlined text-sm">unfold_more</span>
                  </button>
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('paidAmount')}
                    className="inline-flex items-center gap-1 hover:text-primary cursor-pointer"
                  >
                    Paid
                    <span className="material-symbols-outlined text-sm">unfold_more</span>
                  </button>
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('dueAmount')}
                    className="inline-flex items-center gap-1 hover:text-primary cursor-pointer"
                  >
                    Due
                    <span className="material-symbols-outlined text-sm">unfold_more</span>
                  </button>
                </th>
                <th className="py-3 px-3 whitespace-nowrap">Payment Status</th>
                <th className="py-3 px-3 whitespace-nowrap">Order Status</th>
                <th className="py-3 px-3 whitespace-nowrap">Courier</th>
                <th className="py-3 px-3 whitespace-nowrap">Tracking ID</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {pageOrders.map((order) => {
                const trackUrl = buildCourierTrackingUrl(
                  order.courierName,
                  order.trackingId,
                  couriers
                );
                return (
                  <tr
                    key={order.id}
                    className="hover:bg-surface-container-low/50 transition-colors"
                  >
                    <td className="py-3 px-3 font-bold text-primary whitespace-nowrap tabular-nums">
                      <button
                        type="button"
                        onClick={() => onViewOrder(order)}
                        className="hover:underline cursor-pointer"
                      >
                        {order.invoiceNumber}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap tabular-nums">
                      {formatBDDate(order.orderDate)}
                    </td>
                    <td className="py-3 px-3 font-semibold text-on-surface max-w-[140px] truncate">
                      {order.customerName}
                    </td>
                    <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap tabular-nums">
                      {order.customerPhone}
                    </td>
                    <td
                      className="py-3 px-3 text-on-surface max-w-[180px] truncate"
                      title={order.productSummary}
                    >
                      {order.productSummary}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-on-surface whitespace-nowrap tabular-nums">
                      {formatBDT(order.totalAmount)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-secondary whitespace-nowrap tabular-nums">
                      {formatBDT(order.paidAmount)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold whitespace-nowrap tabular-nums ${
                        order.dueAmount > 0 ? 'text-error' : 'text-on-surface-variant'
                      }`}
                    >
                      {formatBDT(order.dueAmount)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getPaymentStatusBadgeClass(
                          order.paymentStatus
                        )}`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(order)}
                        title="Update Order Status"
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer hover:opacity-85 ${getOrderStatusBadgeClass(
                          order.orderStatus
                        )}`}
                      >
                        <span>{order.orderStatus}</span>
                      </button>
                    </td>
                    <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap">
                      {order.courierName || '—'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                      {order.trackingId ? (
                        trackUrl ? (
                          <a
                            href={trackUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary font-semibold hover:underline inline-flex items-center gap-0.5"
                          >
                            <span>{order.trackingId}</span>
                            <span className="material-symbols-outlined text-xs">
                              open_in_new
                            </span>
                          </a>
                        ) : (
                          <span className="font-mono text-on-surface">
                            {order.trackingId}
                          </span>
                        )
                      ) : (
                        <span className="text-outline">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewOrder(order)}
                          title="View Details & Timeline"
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">
                            visibility
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditOrder(order)}
                          title="Edit Order"
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">
                            edit
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(order)}
                          title="Update Status"
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-tertiary cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">
                            published_with_changes
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRecordPayment(order)}
                          title="Record Payment"
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-secondary cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">
                            payments
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditCourier(order)}
                          title="Add / Update Courier"
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">
                            local_shipping
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintInvoice(order)}
                          title="Print Invoice"
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">
                            print
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteOrder(order)}
                          title="Delete Order"
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">
                            delete
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {pageOrders.length === 0 && (
                <tr>
                  <td
                    colSpan={13}
                    className="py-12 text-center text-sm text-on-surface-variant"
                  >
                    No orders match your current search or filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-outline-variant/40 bg-surface-container-low/40 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
          <span className="tabular-nums">
            Showing{' '}
            <strong className="text-on-surface">
              {filteredOrders.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}
            </strong>{' '}
            to{' '}
            <strong className="text-on-surface">
              {Math.min(currentPage * PAGE_SIZE, filteredOrders.length)}
            </strong>{' '}
            of <strong className="text-on-surface">{filteredOrders.length}</strong> orders
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-semibold disabled:opacity-40 hover:bg-surface-container-low cursor-pointer"
            >
              Previous
            </button>
            <span className="px-2 font-semibold tabular-nums">
              Page {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-semibold disabled:opacity-40 hover:bg-surface-container-low cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
