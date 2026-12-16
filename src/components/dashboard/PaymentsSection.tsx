import { useMemo, useState } from 'react';
import {
  Order,
  PAYMENT_METHOD_LIST,
  PAYMENT_TYPE_LIST,
  PaymentMethod,
  PaymentRecord,
  PaymentType,
  exportToCSV,
  formatBDDate,
  formatBDT,
  todayISO,
} from '../../types/erp';

interface PaymentsSectionProps {
  payments: PaymentRecord[];
  orders: Order[];
  onRecordPayment: (order: Order | null) => void;
  onDeletePayment: (payment: PaymentRecord) => void;
  onViewOrder: (order: Order) => void;
}

export function PaymentsSection({
  payments,
  orders,
  onRecordPayment,
  onDeletePayment,
  onViewOrder,
}: PaymentsSectionProps) {
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const orderMap = useMemo(() => {
    const map = new Map<string, Order>();
    orders.forEach((o) => map.set(o.id, o));
    return map;
  }, [orders]);

  const totals = useMemo(() => {
    let collected = 0;
    let refunds = 0;
    for (const p of payments) {
      if (p.paymentType === 'Refund') refunds += p.amount;
      else collected += p.amount;
    }
    const netCollected = Math.max(0, collected - refunds);
    const totalDue = orders
      .filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned')
      .reduce((s, o) => s + o.dueAmount, 0);
    const unpaidCount = orders.filter(
      (o) =>
        o.orderStatus !== 'Cancelled' &&
        o.orderStatus !== 'Returned' &&
        o.paymentStatus !== 'Paid'
    ).length;
    return { collected, refunds, netCollected, totalDue, unpaidCount };
  }, [payments, orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (q) {
        const hay = `${p.invoiceNumber} ${p.customerName} ${p.transactionId} ${p.paymentMethod} ${p.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (methodFilter !== 'ALL' && p.paymentMethod !== (methodFilter as PaymentMethod)) {
        return false;
      }
      if (typeFilter !== 'ALL' && p.paymentType !== (typeFilter as PaymentType)) {
        return false;
      }
      return true;
    });
  }, [payments, search, methodFilter, typeFilter]);

  const handleExport = () => {
    exportToCSV(
      `payments-ledger-${todayISO()}.csv`,
      [
        'Payment Date',
        'Order ID',
        'Customer',
        'Type',
        'Method',
        'Amount (BDT)',
        'Transaction ID',
        'Notes',
      ],
      filtered.map((p) => [
        p.paymentDate,
        p.invoiceNumber,
        p.customerName,
        p.paymentType,
        p.paymentMethod,
        p.paymentType === 'Refund' ? -p.amount : p.amount,
        p.transactionId,
        p.notes,
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">
            Net Collected Payments
          </p>
          <p className="text-xl font-bold text-secondary tabular-nums mt-1">
            {formatBDT(totals.netCollected)}
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            {payments.length} ledger transactions
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">
            Remaining Receivables (Due)
          </p>
          <p className="text-xl font-bold text-error tabular-nums mt-1">
            {formatBDT(totals.totalDue)}
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            Across {totals.unpaidCount} active orders
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Gross Inflows</p>
          <p className="text-xl font-bold text-primary tabular-nums mt-1">
            {formatBDT(totals.collected)}
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            Advance + Partial + Full
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Total Refunds</p>
          <p className="text-xl font-bold text-on-surface tabular-nums mt-1">
            {formatBDT(totals.refunds)}
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            Deducted from net collections
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, customer, TrxID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
            />
          </div>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium"
          >
            <option value="ALL">All Payment Methods</option>
            {PAYMENT_METHOD_LIST.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium"
          >
            <option value="ALL">All Types</option>
            {PAYMENT_TYPE_LIST.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 rounded-xl border border-outline-variant text-xs font-semibold hover:bg-surface-container-low flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">download</span>
            Export CSV
          </button>
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={() => onRecordPayment(null)}
            className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-bold hover:bg-on-secondary-container flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">add</span>
            Record Payment
          </button>
        </div>
      </div>

      {/* Payment Ledger Table */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Order ID</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3 text-right">Order Total</th>
                <th className="py-3 px-3 text-right">Amount Received</th>
                <th className="py-3 px-3 text-right">Remaining Due</th>
                <th className="py-3 px-3">Method</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Transaction ID</th>
                <th className="py-3 px-3">Notes</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {filtered.map((p) => {
                const parent = orderMap.get(p.orderId);
                const isRefund = p.paymentType === 'Refund';
                return (
                  <tr key={p.id} className="hover:bg-surface-container-low/50">
                    <td className="py-3 px-3 whitespace-nowrap tabular-nums text-on-surface-variant">
                      {formatBDDate(p.paymentDate)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-bold text-primary tabular-nums">
                      {parent ? (
                        <button
                          type="button"
                          onClick={() => onViewOrder(parent)}
                          className="hover:underline cursor-pointer"
                        >
                          {p.invoiceNumber}
                        </button>
                      ) : (
                        p.invoiceNumber
                      )}
                    </td>
                    <td className="py-3 px-3 font-semibold text-on-surface">
                      {p.customerName}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-on-surface-variant">
                      {parent ? formatBDT(parent.totalAmount) : '—'}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-bold tabular-nums whitespace-nowrap ${
                        isRefund ? 'text-error' : 'text-secondary'
                      }`}
                    >
                      {isRefund ? '-' : '+'}
                      {formatBDT(p.amount)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold tabular-nums ${
                        parent && parent.dueAmount > 0 ? 'text-error' : 'text-on-surface-variant'
                      }`}
                    >
                      {parent ? formatBDT(parent.dueAmount) : '—'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-medium">
                      {p.paymentMethod}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          isRefund
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {p.paymentType}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-on-surface-variant">
                      {p.transactionId || '—'}
                    </td>
                    <td className="py-3 px-3 text-on-surface-variant max-w-[160px] truncate">
                      {p.notes || '—'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeletePayment(p)}
                        title="Delete Payment & Recalculate Order"
                        className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          delete
                        </span>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={11}
                    className="py-12 text-center text-sm text-on-surface-variant"
                  >
                    No payment records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
