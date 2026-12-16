import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ExpenseRecord,
  Order,
  PaymentRecord,
  exportToCSV,
  formatBDDate,
  formatBDT,
  getCourierStatusBadgeClass,
  getOrderStatusBadgeClass,
  todayISO,
} from '../../types/erp';
import {
  buildOrderStatusDistribution,
  buildPaymentMethodBreakdown,
  buildProductSalesReport,
  buildSalesChartSeries,
  computeCourierMetrics,
  computeFinanceMetrics,
  isWithinDateRange,
} from '../../utils/financeCalc';

type ReportType =
  | 'daily_sales'
  | 'weekly_sales'
  | 'monthly_sales'
  | 'yearly_sales'
  | 'order_status'
  | 'payment_collection'
  | 'due_payment'
  | 'courier_delivery'
  | 'returned_orders'
  | 'expense_report'
  | 'profit_loss'
  | 'product_sales';

const REPORT_TABS: { id: ReportType; label: string }[] = [
  { id: 'daily_sales', label: 'Daily Sales' },
  { id: 'weekly_sales', label: 'Weekly Sales' },
  { id: 'monthly_sales', label: 'Monthly Sales' },
  { id: 'yearly_sales', label: 'Yearly Sales' },
  { id: 'order_status', label: 'Order Status' },
  { id: 'payment_collection', label: 'Payment Collection' },
  { id: 'due_payment', label: 'Due Payments' },
  { id: 'courier_delivery', label: 'Courier Delivery' },
  { id: 'returned_orders', label: 'Returned Orders' },
  { id: 'expense_report', label: 'Expenses' },
  { id: 'profit_loss', label: 'Profit & Loss' },
  { id: 'product_sales', label: 'Product Sales' },
];

interface ReportsSectionProps {
  orders: Order[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
}

export function ReportsSection({
  orders,
  payments,
  expenses,
}: ReportsSectionProps) {
  const [report, setReport] = useState<ReportType>('daily_sales');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filteredOrders = useMemo(
    () => orders.filter((o) => isWithinDateRange(o.orderDate, dateFrom, dateTo)),
    [orders, dateFrom, dateTo]
  );
  const filteredPayments = useMemo(
    () => payments.filter((p) => isWithinDateRange(p.paymentDate, dateFrom, dateTo)),
    [payments, dateFrom, dateTo]
  );
  const filteredExpenses = useMemo(
    () => expenses.filter((e) => isWithinDateRange(e.date, dateFrom, dateTo)),
    [expenses, dateFrom, dateTo]
  );

  const finance = useMemo(
    () => computeFinanceMetrics(filteredOrders, filteredPayments, filteredExpenses),
    [filteredOrders, filteredPayments, filteredExpenses]
  );

  const granularity =
    report === 'weekly_sales'
      ? 'weekly'
      : report === 'monthly_sales'
        ? 'monthly'
        : report === 'yearly_sales'
          ? 'yearly'
          : 'daily';

  const salesSeries = useMemo(
    () => buildSalesChartSeries(filteredOrders, filteredPayments, filteredExpenses, granularity),
    [filteredOrders, filteredPayments, filteredExpenses, granularity]
  );

  const statusDist = useMemo(
    () => buildOrderStatusDistribution(filteredOrders),
    [filteredOrders]
  );

  const methodBreakdown = useMemo(
    () => buildPaymentMethodBreakdown(filteredPayments),
    [filteredPayments]
  );

  const dueOrders = useMemo(
    () =>
      filteredOrders.filter(
        (o) =>
          o.dueAmount > 0 &&
          o.orderStatus !== 'Cancelled' &&
          o.orderStatus !== 'Returned'
      ),
    [filteredOrders]
  );

  const returnedOrders = useMemo(
    () =>
      filteredOrders.filter(
        (o) => o.orderStatus === 'Returned' || o.courierStatus === 'Returned'
      ),
    [filteredOrders]
  );

  const courierMetrics = useMemo(
    () => computeCourierMetrics(filteredOrders),
    [filteredOrders]
  );

  const productSales = useMemo(
    () => buildProductSalesReport(filteredOrders),
    [filteredOrders]
  );

  const handleExportCurrentReport = () => {
    const suffix = `${report}-${todayISO()}.csv`;
    if (
      report === 'daily_sales' ||
      report === 'weekly_sales' ||
      report === 'monthly_sales' ||
      report === 'yearly_sales'
    ) {
      exportToCSV(
        suffix,
        ['Period', 'Orders', 'Sales (BDT)', 'Collected (BDT)', 'Expenses (BDT)'],
        salesSeries.map((r) => [r.label, r.orders, r.sales, r.collected, r.expenses])
      );
    } else if (report === 'order_status') {
      exportToCSV(
        suffix,
        ['Order Status', 'Order Count', 'Total Value (BDT)'],
        statusDist.map((r) => [r.status, r.count, r.amount])
      );
    } else if (report === 'payment_collection') {
      exportToCSV(
        suffix,
        ['Date', 'Invoice', 'Customer', 'Method', 'Type', 'Amount (BDT)', 'Transaction ID'],
        filteredPayments.map((p) => [
          p.paymentDate,
          p.invoiceNumber,
          p.customerName,
          p.paymentMethod,
          p.paymentType,
          p.paymentType === 'Refund' ? -p.amount : p.amount,
          p.transactionId,
        ])
      );
    } else if (report === 'due_payment') {
      exportToCSV(
        suffix,
        ['Invoice', 'Date', 'Customer', 'Phone', 'Total', 'Paid', 'Due', 'Status'],
        dueOrders.map((o) => [
          o.invoiceNumber,
          o.orderDate,
          o.customerName,
          o.customerPhone,
          o.totalAmount,
          o.paidAmount,
          o.dueAmount,
          o.orderStatus,
        ])
      );
    } else if (report === 'courier_delivery') {
      exportToCSV(
        suffix,
        ['Invoice', 'Courier', 'Tracking ID', 'Status', 'Dispatch Date', 'Delivery Date', 'Courier Cost'],
        filteredOrders
          .filter((o) => o.courierName)
          .map((o) => [
            o.invoiceNumber,
            o.courierName,
            o.trackingId,
            o.courierStatus,
            o.dispatchDate,
            o.deliveryDate,
            o.courierCharge,
          ])
      );
    } else if (report === 'returned_orders') {
      exportToCSV(
        suffix,
        ['Invoice', 'Date', 'Customer', 'Courier', 'Order Amount', 'Courier Loss', 'Notes'],
        returnedOrders.map((o) => [
          o.invoiceNumber,
          o.orderDate,
          o.customerName,
          o.courierName,
          o.totalAmount,
          o.courierCharge,
          o.deliveryNotes || o.notes,
        ])
      );
    } else if (report === 'expense_report') {
      exportToCSV(
        suffix,
        ['Date', 'Title', 'Category', 'Method', 'Amount (BDT)'],
        filteredExpenses.map((e) => [e.date, e.title, e.category, e.paymentMethod, e.amount])
      );
    } else if (report === 'profit_loss') {
      exportToCSV(
        suffix,
        ['Line Item', 'Amount (BDT)'],
        [
          ['Product Sales', finance.productSales],
          ['Delivery Income', finance.deliveryIncome],
          ['Total Sales', finance.totalSales],
          ['Product COGS', finance.totalProductCost],
          ['Gross Profit', finance.grossProfit],
          ['Courier Cost', finance.totalCourierCost],
          ['Operating Expenses', finance.operatingExpensesTotal],
          ['Total Expenses', finance.totalExpenses],
          ['Net Profit', finance.netProfit],
        ]
      );
    } else if (report === 'product_sales') {
      exportToCSV(
        suffix,
        ['Product', 'SKU', 'Units Sold', 'Revenue (BDT)', 'COGS (BDT)', 'Gross Profit (BDT)'],
        productSales.map((p) => [p.productName, p.sku, p.unitsSold, p.revenue, p.cost, p.profit])
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Report Selector & Date Filter Bar */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Report start date"
              className="px-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
            />
            <span className="text-xs text-on-surface-variant">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Report end date"
              className="px-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
            />
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                className="px-3 py-1.5 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                Clear Dates
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCurrentReport}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">download</span>
            Export Current Report (CSV)
          </button>
        </div>

        {/* 12 Report Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {REPORT_TABS.map((t) => {
            const active = report === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setReport(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Orders in Range</p>
          <p className="text-xl font-bold tabular-nums mt-1">{filteredOrders.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Total Sales</p>
          <p className="text-xl font-bold text-primary tabular-nums mt-1">
            {formatBDT(finance.totalSales)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Payments Collected</p>
          <p className="text-xl font-bold text-secondary tabular-nums mt-1">
            {formatBDT(finance.totalPaymentsReceived)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Net Profit</p>
          <p
            className={`text-xl font-bold tabular-nums mt-1 ${
              finance.netProfit >= 0 ? 'text-secondary' : 'text-error'
            }`}
          >
            {formatBDT(finance.netProfit)}
          </p>
        </div>
      </div>

      {/* Dynamic Report Body */}
      {(report === 'daily_sales' ||
        report === 'weekly_sales' ||
        report === 'monthly_sales' ||
        report === 'yearly_sales') && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5">
            <h3 className="text-sm font-bold text-on-surface mb-4">
              {REPORT_TABS.find((t) => t.id === report)?.label} Chart (BDT)
            </h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e9e1df" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#554336' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#554336' }}
                    tickFormatter={(v) => `৳${Number(v).toLocaleString('en-IN')}`}
                    width={76}
                  />
                  <Tooltip
                    formatter={(val: unknown) => formatBDT(Number(val) || 0)}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #dbc2b0', fontSize: '12px' }}
                  />
                  <Bar dataKey="sales" name="Sales" fill="#8d4b00" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="collected" name="Collected" fill="#006d30" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4 text-right">Active Orders</th>
                  <th className="py-3 px-4 text-right">Sales Revenue</th>
                  <th className="py-3 px-4 text-right">Payments Collected</th>
                  <th className="py-3 px-4 text-right">Total Costs & Expenses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 tabular-nums">
                {salesSeries.map((row) => (
                  <tr key={row.label} className="hover:bg-surface-container-low/50">
                    <td className="py-3 px-4 font-semibold">{row.label}</td>
                    <td className="py-3 px-4 text-right">{row.orders}</td>
                    <td className="py-3 px-4 text-right font-bold text-primary">
                      {formatBDT(row.sales)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-secondary">
                      {formatBDT(row.collected)}
                    </td>
                    <td className="py-3 px-4 text-right text-error">
                      {formatBDT(row.expenses)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {report === 'order_status' && (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-4">Workflow Stage</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Share</th>
                <th className="py-3 px-4 text-right">Total Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 tabular-nums">
              {statusDist.map((row) => (
                <tr key={row.status}>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getOrderStatusBadgeClass(
                        row.status
                      )}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold">{row.count}</td>
                  <td className="py-3 px-4 text-right text-on-surface-variant">
                    {filteredOrders.length
                      ? `${Math.round((row.count / filteredOrders.length) * 100)}%`
                      : '0%'}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-primary">
                    {formatBDT(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {report === 'payment_collection' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {methodBreakdown.map((m) => (
              <div
                key={m.method}
                className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50"
              >
                <p className="text-xs text-on-surface-variant font-semibold">{m.method}</p>
                <p className="text-lg font-bold text-secondary tabular-nums mt-1">
                  {formatBDT(m.netAmount)}
                </p>
                <p className="text-[11px] text-on-surface-variant">{m.count} transactions</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 tabular-nums">
                {filteredPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4">{formatBDDate(p.paymentDate)}</td>
                    <td className="py-3 px-4 font-bold text-primary">{p.invoiceNumber}</td>
                    <td className="py-3 px-4">{p.customerName}</td>
                    <td className="py-3 px-4">{p.paymentMethod}</td>
                    <td className="py-3 px-4">{p.paymentType}</td>
                    <td
                      className={`py-3 px-4 text-right font-bold ${
                        p.paymentType === 'Refund' ? 'text-error' : 'text-secondary'
                      }`}
                    >
                      {p.paymentType === 'Refund' ? '-' : '+'}
                      {formatBDT(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {report === 'due_payment' && (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Due Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 tabular-nums">
              {dueOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-4 font-bold text-primary">{o.invoiceNumber}</td>
                  <td className="py-3 px-4">{formatBDDate(o.orderDate)}</td>
                  <td className="py-3 px-4 font-semibold">{o.customerName}</td>
                  <td className="py-3 px-4">{o.customerPhone}</td>
                  <td className="py-3 px-4 text-right">{formatBDT(o.totalAmount)}</td>
                  <td className="py-3 px-4 text-right text-secondary">{formatBDT(o.paidAmount)}</td>
                  <td className="py-3 px-4 text-right font-bold text-error">
                    {formatBDT(o.dueAmount)}
                  </td>
                </tr>
              ))}
              {dueOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-on-surface-variant">
                    No outstanding due balances in this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {report === 'courier_delivery' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
              <p className="text-on-surface-variant">Total Sent</p>
              <p className="text-lg font-bold mt-1">{courierMetrics.totalSent}</p>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
              <p className="text-on-surface-variant">Delivered</p>
              <p className="text-lg font-bold text-secondary mt-1">{courierMetrics.delivered}</p>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
              <p className="text-on-surface-variant">Failed / Returned</p>
              <p className="text-lg font-bold text-error mt-1">
                {courierMetrics.failed + courierMetrics.returned}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
              <p className="text-on-surface-variant">Total Courier Charges</p>
              <p className="text-lg font-bold text-primary mt-1">
                {formatBDT(courierMetrics.totalCourierCharges)}
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Courier</th>
                  <th className="py-3 px-4">Tracking ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Courier Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 tabular-nums">
                {filteredOrders
                  .filter((o) => o.courierName)
                  .map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 px-4 font-bold text-primary">{o.invoiceNumber}</td>
                      <td className="py-3 px-4">{o.courierName}</td>
                      <td className="py-3 px-4 font-mono">{o.trackingId || '—'}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getCourierStatusBadgeClass(
                            o.courierStatus
                          )}`}
                        >
                          {o.courierStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-error">
                        {formatBDT(o.courierCharge)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {report === 'returned_orders' && (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Courier</th>
                <th className="py-3 px-4 text-right">Order Value</th>
                <th className="py-3 px-4 text-right">Courier Charge Lost</th>
                <th className="py-3 px-4">Reason / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 tabular-nums">
              {returnedOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-4 font-bold text-primary">{o.invoiceNumber}</td>
                  <td className="py-3 px-4">{formatBDDate(o.orderDate)}</td>
                  <td className="py-3 px-4 font-semibold">{o.customerName}</td>
                  <td className="py-3 px-4">{o.courierName || '—'}</td>
                  <td className="py-3 px-4 text-right">{formatBDT(o.totalAmount)}</td>
                  <td className="py-3 px-4 text-right font-bold text-error">
                    {formatBDT(o.courierCharge)}
                  </td>
                  <td className="py-3 px-4 text-on-surface-variant">
                    {o.deliveryNotes || o.notes || '—'}
                  </td>
                </tr>
              ))}
              {returnedOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-on-surface-variant">
                    No returned parcels in this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {report === 'expense_report' && (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 tabular-nums">
              {filteredExpenses.map((e) => (
                <tr key={e.id}>
                  <td className="py-3 px-4">{formatBDDate(e.date)}</td>
                  <td className="py-3 px-4 font-semibold">{e.title}</td>
                  <td className="py-3 px-4">{e.category}</td>
                  <td className="py-3 px-4">{e.paymentMethod}</td>
                  <td className="py-3 px-4 text-right font-bold text-error">
                    {formatBDT(e.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {report === 'profit_loss' && (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 max-w-2xl space-y-3 text-sm tabular-nums">
          <h3 className="text-base font-bold text-on-surface">
            Profit & Loss Statement (BDT)
          </h3>
          <div className="flex justify-between py-2 border-b border-outline-variant/30">
            <span>Net Product Sales</span>
            <span className="font-semibold">{formatBDT(finance.productSales)}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-outline-variant/30">
            <span>Delivery Income</span>
            <span className="font-semibold">{formatBDT(finance.deliveryIncome)}</span>
          </div>
          <div className="flex justify-between py-2 font-bold text-primary border-b border-outline-variant/50">
            <span>Total Revenue</span>
            <span>{formatBDT(finance.totalSales)}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-outline-variant/30 text-error">
            <span>Less: Product Cost of Goods Sold (COGS)</span>
            <span>- {formatBDT(finance.totalProductCost)}</span>
          </div>
          <div className="flex justify-between py-2 font-bold border-b border-outline-variant/50">
            <span>Gross Profit</span>
            <span>{formatBDT(finance.grossProfit)}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-outline-variant/30 text-error">
            <span>Less: Courier Charges & Logistics</span>
            <span>- {formatBDT(finance.totalCourierCost)}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-outline-variant/30 text-error">
            <span>Less: Operating Expenses (Ads, Packaging, Office, Other)</span>
            <span>- {formatBDT(finance.operatingExpensesTotal)}</span>
          </div>
          <div className="flex justify-between py-3 text-base font-bold">
            <span>Net Profit</span>
            <span className={finance.netProfit >= 0 ? 'text-secondary' : 'text-error'}>
              {formatBDT(finance.netProfit)}
            </span>
          </div>
        </div>
      )}

      {report === 'product_sales' && (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4 text-right">Units Sold</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-4 text-right">COGS</th>
                <th className="py-3 px-4 text-right">Gross Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 tabular-nums">
              {productSales.map((p) => (
                <tr key={p.sku + p.productName}>
                  <td className="py-3 px-4 font-semibold">{p.productName}</td>
                  <td className="py-3 px-4 font-mono text-on-surface-variant">{p.sku}</td>
                  <td className="py-3 px-4 text-right font-bold">{p.unitsSold}</td>
                  <td className="py-3 px-4 text-right font-bold text-primary">
                    {formatBDT(p.revenue)}
                  </td>
                  <td className="py-3 px-4 text-right text-on-surface-variant">
                    {formatBDT(p.cost)}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-secondary">
                    {formatBDT(p.profit)}
                  </td>
                </tr>
              ))}
              {productSales.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-on-surface-variant">
                    No active product sales in this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
