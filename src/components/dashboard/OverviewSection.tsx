import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DashboardSection,
  ExpenseRecord,
  Order,
  OrderQuickFilter,
  PaymentRecord,
  formatBDDate,
  formatBDT,
  getOrderStatusBadgeClass,
  getPaymentStatusBadgeClass,
} from '../../types/erp';
import {
  buildOrderStatusDistribution,
  buildSalesChartSeries,
  computeDashboardMetrics,
} from '../../utils/financeCalc';

interface OverviewSectionProps {
  orders: Order[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  onNavigateWithFilter: (section: DashboardSection, filter?: OrderQuickFilter) => void;
  onCreateOrder: () => void;
  onViewOrder: (order: Order) => void;
  onSeedSampleData: () => void;
  seeding: boolean;
}

export function OverviewSection({
  orders,
  payments,
  expenses,
  onNavigateWithFilter,
  onCreateOrder,
  onViewOrder,
  onSeedSampleData,
  seeding,
}: OverviewSectionProps) {
  const metrics = useMemo(
    () => computeDashboardMetrics(orders, payments, expenses),
    [orders, payments, expenses]
  );

  const chartData = useMemo(
    () => buildSalesChartSeries(orders, payments, expenses, 'daily').slice(-14),
    [orders, payments, expenses]
  );

  const statusDist = useMemo(
    () => buildOrderStatusDistribution(orders),
    [orders]
  );

  const kpiCards: {
    id: string;
    label: string;
    value: string;
    hint: string;
    icon: string;
    tone: 'primary' | 'secondary' | 'amber' | 'danger' | 'neutral';
    onClick: () => void;
  }[] = [
    {
      id: 'total-orders',
      label: 'Total Orders',
      value: metrics.totalOrders.toLocaleString('en-IN'),
      hint: 'All recorded orders',
      icon: 'shopping_bag',
      tone: 'primary',
      onClick: () => onNavigateWithFilter('orders', { status: 'ALL', paymentStatus: 'ALL' }),
    },
    {
      id: 'todays-orders',
      label: "Today's Orders",
      value: metrics.todaysOrders.toLocaleString('en-IN'),
      hint: 'Placed today',
      icon: 'today',
      tone: 'primary',
      onClick: () => onNavigateWithFilter('orders', { todayOnly: true }),
    },
    {
      id: 'pending-orders',
      label: 'Pending Orders',
      value: metrics.pendingOrders.toLocaleString('en-IN'),
      hint: 'New / Processing / Ready',
      icon: 'pending_actions',
      tone: 'amber',
      onClick: () => onNavigateWithFilter('orders', { status: 'PENDING_GROUP' }),
    },
    {
      id: 'confirmed-orders',
      label: 'Confirmed Orders',
      value: metrics.confirmedOrders.toLocaleString('en-IN'),
      hint: 'Ready to process',
      icon: 'verified',
      tone: 'secondary',
      onClick: () => onNavigateWithFilter('orders', { status: 'Order Confirmed' }),
    },
    {
      id: 'cancelled-orders',
      label: 'Cancelled Orders',
      value: metrics.cancelledOrders.toLocaleString('en-IN'),
      hint: 'Excluded from sales',
      icon: 'cancel',
      tone: 'danger',
      onClick: () => onNavigateWithFilter('orders', { status: 'Cancelled' }),
    },
    {
      id: 'total-sales',
      label: 'Total Sales',
      value: formatBDT(metrics.totalSales),
      hint: 'Active order revenue',
      icon: 'trending_up',
      tone: 'primary',
      onClick: () => onNavigateWithFilter('finance'),
    },
    {
      id: 'total-collected',
      label: 'Total Collected Payments',
      value: formatBDT(metrics.totalCollectedPayments),
      hint: 'Verified payment ledger',
      icon: 'payments',
      tone: 'secondary',
      onClick: () => onNavigateWithFilter('payments'),
    },
    {
      id: 'total-due',
      label: 'Total Due',
      value: formatBDT(metrics.totalDue),
      hint: 'Outstanding receivables',
      icon: 'account_balance_wallet',
      tone: 'amber',
      onClick: () => onNavigateWithFilter('orders', { paymentStatus: 'HAS_DUE' }),
    },
    {
      id: 'total-delivery',
      label: 'Total Delivery',
      value: metrics.totalDelivery.toLocaleString('en-IN'),
      hint: 'Dispatched & delivered',
      icon: 'local_shipping',
      tone: 'neutral',
      onClick: () => onNavigateWithFilter('courier'),
    },
    {
      id: 'delivered-orders',
      label: 'Delivered Orders',
      value: metrics.deliveredOrders.toLocaleString('en-IN'),
      hint: 'Successfully completed',
      icon: 'task_alt',
      tone: 'secondary',
      onClick: () => onNavigateWithFilter('orders', { status: 'Delivered' }),
    },
    {
      id: 'returned-orders',
      label: 'Returned Orders',
      value: metrics.returnedOrders.toLocaleString('en-IN'),
      hint: 'Parcel returns',
      icon: 'assignment_return',
      tone: 'danger',
      onClick: () => onNavigateWithFilter('orders', { status: 'Returned' }),
    },
    {
      id: 'total-expenses',
      label: 'Total Expenses',
      value: formatBDT(metrics.totalExpenses),
      hint: 'COGS + Courier + Ops',
      icon: 'receipt_long',
      tone: 'danger',
      onClick: () => onNavigateWithFilter('expenses'),
    },
    {
      id: 'net-profit',
      label: 'Net Profit',
      value: formatBDT(metrics.netProfit),
      hint: metrics.netProfit >= 0 ? 'Sales minus total costs' : 'Net deficit',
      icon: 'account_balance',
      tone: metrics.netProfit >= 0 ? 'secondary' : 'danger',
      onClick: () => onNavigateWithFilter('finance'),
    },
  ];

  const toneIconClass = (tone: 'primary' | 'secondary' | 'amber' | 'danger' | 'neutral') => {
    switch (tone) {
      case 'primary':
        return 'bg-primary-fixed/60 text-primary';
      case 'secondary':
        return 'bg-secondary-fixed/50 text-secondary';
      case 'amber':
        return 'bg-tertiary-fixed/70 text-tertiary';
      case 'danger':
        return 'bg-error-container text-on-error-container';
      default:
        return 'bg-surface-container-high text-on-surface-variant';
    }
  };

  return (
    <div className="space-y-6">
      {/* Empty State Quick Setup Banner */}
      {orders.length === 0 && (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/60 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-on-surface">
              Your Order & Finance Database is Ready
            </h2>
            <p className="text-sm text-on-surface-variant">
              Create your first order manually or load sample Bangladeshi ecommerce orders,
              products, customers, payments, and expenses into your live database.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSampleData}
              className="px-4 py-2.5 rounded-xl bg-secondary text-on-secondary text-sm font-semibold hover:bg-on-secondary-container transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-lg">database</span>
              <span>{seeding ? 'Loading Data...' : 'Load Sample Business Data'}</span>
            </button>
            <button
              type="button"
              onClick={onCreateOrder}
              className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-lg">add</span>
              <span>Create First Order</span>
            </button>
          </div>
        </div>
      )}

      {/* 13 Clickable Summary KPI Cards */}
      <section aria-label="Dashboard Key Metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {kpiCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className="text-left p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50 hover:border-primary/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-on-surface-variant leading-snug">
                  {card.label}
                </span>
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${toneIconClass(
                    card.tone
                  )}`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {card.icon}
                  </span>
                </span>
              </div>
              <div>
                <p
                  className={`text-xl font-bold tabular-nums tracking-tight ${
                    card.id === 'net-profit'
                      ? metrics.netProfit >= 0
                        ? 'text-secondary'
                        : 'text-error'
                      : 'text-on-surface'
                  }`}
                >
                  {card.value}
                </p>
                <p className="text-[11px] text-on-surface-variant mt-0.5 flex items-center justify-between">
                  <span>{card.hint}</span>
                  <span className="material-symbols-outlined text-xs opacity-0 group-hover:opacity-100 text-primary transition-opacity">
                    arrow_forward
                  </span>
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Charts Row: Revenue vs Collection vs Expenses + Order Pipeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-on-surface">
                Sales Revenue, Payment Collection & Expenses
              </h2>
              <p className="text-xs text-on-surface-variant">
                Daily financial trend (Sales and Collections tracked separately)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
                Sales
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-secondary" />
                Collected
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-error" />
                Expenses
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8d4b00" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#8d4b00" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="collectedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#006d30" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#006d30" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e9e1df" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#554336' }}
                    tickFormatter={(v) => formatBDDate(String(v)).slice(0, 6)}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#554336' }}
                    tickFormatter={(v) => `৳${Number(v).toLocaleString('en-IN')}`}
                    width={72}
                  />
                  <Tooltip
                    formatter={(val: unknown) => formatBDT(Number(val) || 0)}
                    labelFormatter={(lbl) => formatBDDate(String(lbl))}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #dbc2b0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    name="Sales"
                    stroke="#8d4b00"
                    strokeWidth={2}
                    fill="url(#salesGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="collected"
                    name="Collected"
                    stroke="#006d30"
                    strokeWidth={2}
                    fill="url(#collectedGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#ba1a1a"
                    strokeWidth={1.75}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-on-surface-variant">
                Add orders and payments to view daily financial trends.
              </div>
            )}
          </div>
        </div>

        {/* Order Status Breakdown */}
        <div className="xl:col-span-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-base font-bold text-on-surface">
              Order Workflow Pipeline
            </h2>
            <p className="text-xs text-on-surface-variant">
              Click any status to filter orders
            </p>
          </div>
          <div className="space-y-2.5 flex-1">
            {statusDist.map((row) => {
              const pct =
                orders.length > 0 ? Math.round((row.count / orders.length) * 100) : 0;
              return (
                <button
                  key={row.status}
                  type="button"
                  onClick={() =>
                    onNavigateWithFilter('orders', { status: row.status })
                  }
                  className="w-full text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-on-surface group-hover:text-primary transition-colors">
                      {row.status}
                    </span>
                    <span className="tabular-nums text-on-surface-variant font-semibold">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        row.status === 'Delivered'
                          ? 'bg-secondary'
                          : row.status === 'Cancelled' || row.status === 'Returned'
                            ? 'bg-error'
                            : 'bg-primary'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-on-surface">Recent Orders</h2>
            <p className="text-xs text-on-surface-variant">
              Latest activity across your store
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateWithFilter('orders', { status: 'ALL', paymentStatus: 'ALL' })}
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View All Orders</span>
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-surface-container-low text-xs font-semibold text-on-surface-variant border-b border-outline-variant/40">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Products</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Due</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {orders.slice(0, 6).map((order) => (
                <tr
                  key={order.id}
                  onClick={() => onViewOrder(order)}
                  className="hover:bg-surface-container-low/60 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-bold text-primary tabular-nums whitespace-nowrap">
                    {order.invoiceNumber}
                  </td>
                  <td className="py-3 px-4 text-xs text-on-surface-variant whitespace-nowrap tabular-nums">
                    {formatBDDate(order.orderDate)}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-on-surface truncate max-w-[160px]">
                      {order.customerName}
                    </p>
                    <p className="text-[11px] text-on-surface-variant tabular-nums">
                      {order.customerPhone}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-on-surface-variant max-w-[200px] truncate">
                    {order.productSummary}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                    {formatBDT(order.totalAmount)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap ${
                      order.dueAmount > 0 ? 'text-error' : 'text-secondary'
                    }`}
                  >
                    {formatBDT(order.dueAmount)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getPaymentStatusBadgeClass(
                        order.paymentStatus
                      )}`}
                    >
                      {order.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getOrderStatusBadgeClass(
                        order.orderStatus
                      )}`}
                    >
                      {order.orderStatus}
                    </span>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-sm text-on-surface-variant"
                  >
                    No orders recorded yet.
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
