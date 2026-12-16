import { useMemo, useState } from 'react';
import {
  COURIER_STATUS_LIST,
  CourierConfig,
  CourierStatus,
  Order,
  buildCourierTrackingUrl,
  formatBDDate,
  formatBDT,
  getCourierStatusBadgeClass,
} from '../../types/erp';
import { computeCourierMetrics } from '../../utils/financeCalc';

interface CourierSectionProps {
  orders: Order[];
  couriers: CourierConfig[];
  onEditCourier: (order: Order) => void;
  onViewOrder: (order: Order) => void;
}

export function CourierSection({
  orders,
  couriers,
  onEditCourier,
  onViewOrder,
}: CourierSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [companyFilter, setCompanyFilter] = useState<string>('ALL');

  const metrics = useMemo(() => computeCourierMetrics(orders), [orders]);

  const companyList = useMemo(() => {
    const s = new Set<string>(couriers.map((c) => c.name));
    orders.forEach((o) => {
      if (o.courierName) s.add(o.courierName);
    });
    return Array.from(s).sort();
  }, [orders, couriers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .filter((o) => {
        if (q) {
          const hay = `${o.invoiceNumber} ${o.customerName} ${o.customerPhone} ${o.courierName} ${o.trackingId}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (statusFilter !== 'ALL' && o.courierStatus !== (statusFilter as CourierStatus)) {
          return false;
        }
        if (companyFilter !== 'ALL') {
          if (companyFilter === 'UNASSIGNED') {
            if (o.courierName.trim() !== '') return false;
          } else if (o.courierName !== companyFilter) {
            return false;
          }
        }
        return true;
      });
  }, [orders, search, statusFilter, companyFilter]);

  const kpis = [
    {
      label: 'Total Orders Sent to Courier',
      value: metrics.totalSent,
      tone: 'text-primary',
      filter: 'ALL',
    },
    {
      label: 'Orders in Transit',
      value: metrics.inTransit,
      tone: 'text-cyan-700',
      filter: 'In Transit',
    },
    {
      label: 'Successfully Delivered',
      value: metrics.delivered,
      tone: 'text-secondary',
      filter: 'Delivered',
    },
    {
      label: 'Failed Deliveries',
      value: metrics.failed,
      tone: 'text-error',
      filter: 'Delivery Failed',
    },
    {
      label: 'Returned Parcels',
      value: metrics.returned,
      tone: 'text-rose-700',
      filter: 'Returned',
    },
    {
      label: 'Pending Courier Orders',
      value: metrics.pendingCourierOrders,
      tone: 'text-tertiary',
      filter: 'Pending Dispatch',
    },
    {
      label: 'Total Courier Charges',
      value: formatBDT(metrics.totalCourierCharges),
      tone: 'text-on-surface',
      filter: 'ALL',
    },
  ];

  return (
    <div className="space-y-5">
      {/* 7 Courier Dashboard KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => setStatusFilter(k.filter)}
            className="text-left p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant/50 hover:border-primary/50 transition-colors cursor-pointer"
          >
            <p className="text-[11px] font-semibold text-on-surface-variant leading-snug">
              {k.label}
            </p>
            <p className={`text-lg font-bold tabular-nums mt-1.5 ${k.tone}`}>
              {k.value}
            </p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3 top-1/2 -translate-y-1/2">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tracking ID, invoice, customer..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium"
        >
          <option value="ALL">All Courier Statuses</option>
          {COURIER_STATUS_LIST.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium"
        >
          <option value="ALL">All Companies</option>
          <option value="UNASSIGNED">Unassigned</option>
          {companyList.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Courier Parcels Table */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-3">Order ID</th>
                <th className="py-3 px-3">Customer & Destination</th>
                <th className="py-3 px-3">Courier Company</th>
                <th className="py-3 px-3">Tracking Number</th>
                <th className="py-3 px-3">Dispatch Date</th>
                <th className="py-3 px-3">Delivery Date</th>
                <th className="py-3 px-3 text-right">Customer Charge</th>
                <th className="py-3 px-3 text-right">Courier Cost</th>
                <th className="py-3 px-3">Delivery Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {filtered.map((o) => {
                const trackUrl = buildCourierTrackingUrl(
                  o.courierName,
                  o.trackingId,
                  couriers
                );
                return (
                  <tr key={o.id} className="hover:bg-surface-container-low/50">
                    <td className="py-3 px-3 font-bold text-primary whitespace-nowrap tabular-nums">
                      <button
                        type="button"
                        onClick={() => onViewOrder(o)}
                        className="hover:underline cursor-pointer"
                      >
                        {o.invoiceNumber}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-on-surface">{o.customerName}</p>
                      <p className="text-[11px] text-on-surface-variant max-w-[200px] truncate">
                        {o.customerAddress || o.customerPhone}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-medium whitespace-nowrap">
                      {o.courierName || (
                        <span className="text-outline italic">Not assigned</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {o.trackingId ? (
                        trackUrl ? (
                          <a
                            href={trackUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono font-semibold text-primary hover:underline"
                          >
                            <span>{o.trackingId}</span>
                            <span className="material-symbols-outlined text-xs">
                              open_in_new
                            </span>
                          </a>
                        ) : (
                          <span className="font-mono">{o.trackingId}</span>
                        )
                      ) : (
                        <span className="text-outline">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap tabular-nums text-on-surface-variant">
                      {formatBDDate(o.dispatchDate)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap tabular-nums text-on-surface-variant">
                      {formatBDDate(o.deliveryDate)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-medium">
                      {formatBDT(o.deliveryCharge)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-error">
                      {formatBDT(o.courierCharge)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getCourierStatusBadgeClass(
                          o.courierStatus
                        )}`}
                      >
                        {o.courierStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onEditCourier(o)}
                        className="px-3 py-1.5 rounded-lg bg-primary-fixed/60 text-primary text-xs font-bold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                      >
                        {o.courierName ? 'Update' : 'Assign Courier'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={10}
                    className="py-12 text-center text-sm text-on-surface-variant"
                  >
                    No courier parcels match your filter.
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
