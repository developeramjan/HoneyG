import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  EXPENSE_CATEGORY_LIST,
  ExpenseRecord,
  Order,
  PaymentRecord,
  formatBDT,
} from '../../types/erp';
import {
  buildPaymentMethodBreakdown,
  computeFinanceMetrics,
} from '../../utils/financeCalc';

interface FinanceSectionProps {
  orders: Order[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
}

export function FinanceSection({
  orders,
  payments,
  expenses,
}: FinanceSectionProps) {
  const finance = useMemo(
    () => computeFinanceMetrics(orders, payments, expenses),
    [orders, payments, expenses]
  );

  const methodBreakdown = useMemo(
    () => buildPaymentMethodBreakdown(payments),
    [payments]
  );

  const plChartData = [
    { name: 'Total Sales', amount: finance.totalSales, fill: '#8d4b00' },
    { name: 'Collected Cash', amount: finance.totalPaymentsReceived, fill: '#006d30' },
    { name: 'Product COGS', amount: finance.totalProductCost, fill: '#a36700' },
    { name: 'Courier Cost', amount: finance.totalCourierCost, fill: '#887364' },
    { name: 'Operating Exp', amount: finance.operatingExpensesTotal, fill: '#ba1a1a' },
    {
      name: 'Net Profit',
      amount: finance.netProfit,
      fill: finance.netProfit >= 0 ? '#007233' : '#ba1a1a',
    },
  ];

  const summaryCards = [
    { label: 'Total Sales Revenue', value: finance.totalSales, note: 'Active orders (accrual)', tone: 'text-primary' },
    { label: 'Total Payments Received', value: finance.totalPaymentsReceived, note: 'Verified cash collected', tone: 'text-secondary' },
    { label: 'Outstanding Receivables', value: finance.outstandingReceivables, note: 'Unpaid & COD due', tone: 'text-tertiary' },
    { label: 'Total Product Cost (COGS)', value: finance.totalProductCost, note: 'From sold items', tone: 'text-on-surface' },
    { label: 'Total Courier Cost', value: finance.totalCourierCost, note: 'Parcel + extra courier fees', tone: 'text-on-surface' },
    { label: 'Total Expenses', value: finance.totalExpenses, note: 'COGS + Courier + Operating', tone: 'text-error' },
    { label: 'Gross Profit', value: finance.grossProfit, note: 'Product Sales − COGS', tone: finance.grossProfit >= 0 ? 'text-secondary' : 'text-error' },
    { label: 'Net Profit', value: finance.netProfit, note: 'Total Sales − Total Expenses', tone: finance.netProfit >= 0 ? 'text-secondary' : 'text-error' },
  ];

  return (
    <div className="space-y-6">
      {/* 8 Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c) => (
          <div
            key={c.label}
            className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50"
          >
            <p className="text-xs font-semibold text-on-surface-variant">{c.label}</p>
            <p className={`text-xl font-bold tabular-nums mt-1 ${c.tone}`}>
              {formatBDT(c.value)}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">{c.note}</p>
          </div>
        ))}
      </div>

      {/* P&L Overview Chart */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-on-surface">
            Financial Statement Comparison (BDT)
          </h2>
          <p className="text-xs text-on-surface-variant">
            Sales revenue and payment collection are tracked separately to prevent double counting
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={plChartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e9e1df" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#554336' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#554336' }}
                tickFormatter={(v) => `৳${Number(v).toLocaleString('en-IN')}`}
                width={76}
              />
              <Tooltip
                formatter={(val: unknown) => formatBDT(Number(val) || 0)}
                contentStyle={{ borderRadius: '12px', border: '1px solid #dbc2b0', fontSize: '12px' }}
              />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                {plChartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Income vs Expense Ledgers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income Breakdown */}
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 space-y-4">
          <h3 className="text-base font-bold text-on-surface">
            Revenue & Payment Collection Breakdown
          </h3>

          <div className="space-y-2 text-xs tabular-nums">
            <p className="font-bold text-on-surface-variant uppercase tracking-wide text-[11px]">
              Booked Sales Revenue (Accrual)
            </p>
            <div className="flex justify-between py-2 border-b border-outline-variant/30">
              <span>Net Product Sales (Subtotal − Discount)</span>
              <span className="font-bold text-on-surface">{formatBDT(finance.productSales)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-outline-variant/30">
              <span>Customer Delivery Income</span>
              <span className="font-bold text-on-surface">{formatBDT(finance.deliveryIncome)}</span>
            </div>
            <div className="flex justify-between py-2 font-bold text-primary text-sm">
              <span>Total Sales Revenue</span>
              <span>{formatBDT(finance.totalSales)}</span>
            </div>
          </div>

          <div className="space-y-2 text-xs tabular-nums pt-2">
            <p className="font-bold text-on-surface-variant uppercase tracking-wide text-[11px]">
              Payment Ledger Collections (Cash Basis)
            </p>
            <div className="flex justify-between py-2 border-b border-outline-variant/30">
              <span>Advance Payments</span>
              <span className="font-semibold text-secondary">{formatBDT(finance.advancePayments)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-outline-variant/30">
              <span>Partial Payments</span>
              <span className="font-semibold text-secondary">{formatBDT(finance.partialPayments)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-outline-variant/30">
              <span>Full Payments</span>
              <span className="font-semibold text-secondary">{formatBDT(finance.fullPayments)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-outline-variant/30 text-error">
              <span>Less: Refunds Issued</span>
              <span>- {formatBDT(finance.refundsTotal)}</span>
            </div>
            <div className="flex justify-between py-2 font-bold text-secondary text-sm">
              <span>Net Collected Payments</span>
              <span>{formatBDT(finance.totalPaymentsReceived)}</span>
            </div>
          </div>

          {methodBreakdown.length > 0 && (
            <div className="pt-2 space-y-2 text-xs tabular-nums">
              <p className="font-bold text-on-surface-variant uppercase tracking-wide text-[11px]">
                Collection by Payment Method
              </p>
              <div className="grid grid-cols-2 gap-2">
                {methodBreakdown.map((m) => (
                  <div
                    key={m.method}
                    className="p-2.5 rounded-xl bg-surface-container-low flex items-center justify-between"
                  >
                    <span className="font-semibold text-on-surface">{m.method}</span>
                    <span className="font-bold text-secondary">{formatBDT(m.netAmount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Expense Breakdown */}
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 space-y-4">
          <h3 className="text-base font-bold text-on-surface">
            Cost of Goods & Expense Breakdown
          </h3>

          <div className="space-y-2 text-xs tabular-nums">
            <p className="font-bold text-on-surface-variant uppercase tracking-wide text-[11px]">
              Direct Order Costs
            </p>
            <div className="flex justify-between py-2 border-b border-outline-variant/30">
              <span>Product Cost of Goods Sold (COGS)</span>
              <span className="font-bold text-on-surface">{formatBDT(finance.totalProductCost)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-outline-variant/30">
              <span>Order Courier Dispatch Charges</span>
              <span className="font-bold text-on-surface">{formatBDT(finance.orderCourierCost)}</span>
            </div>
          </div>

          <div className="space-y-2 text-xs tabular-nums pt-2">
            <p className="font-bold text-on-surface-variant uppercase tracking-wide text-[11px]">
              Recorded Business Expenses
            </p>
            {EXPENSE_CATEGORY_LIST.map((cat) => (
              <div
                key={cat}
                className="flex justify-between py-2 border-b border-outline-variant/30"
              >
                <span>{cat}</span>
                <span className="font-semibold text-on-surface">
                  {formatBDT(finance.manualExpensesByCategory[cat] ?? 0)}
                </span>
              </div>
            ))}
            <div className="flex justify-between py-2 font-bold text-error text-sm">
              <span>Total Combined Costs & Expenses</span>
              <span>{formatBDT(finance.totalExpenses)}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="font-semibold text-on-surface-variant">Gross Profit</span>
              <span className="font-bold text-on-surface">{formatBDT(finance.grossProfit)}</span>
            </div>
            <div className="flex justify-between text-base">
              <span className="font-bold text-on-surface">Net Business Profit</span>
              <span
                className={`font-bold ${
                  finance.netProfit >= 0 ? 'text-secondary' : 'text-error'
                }`}
              >
                {formatBDT(finance.netProfit)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
