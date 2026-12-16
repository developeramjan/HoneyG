import { FormEvent, useMemo, useState } from 'react';
import {
  Customer,
  CustomerWithMetrics,
  Order,
  formatBDDate,
  formatBDT,
  getOrderStatusBadgeClass,
} from '../../types/erp';
import { computeCustomerMetrics } from '../../utils/financeCalc';
import { CustomerInput } from '../../services/erpService';

interface CustomersSectionProps {
  customers: Customer[];
  orders: Order[];
  onSaveCustomer: (input: CustomerInput, existing?: Customer) => Promise<void>;
  onDeleteCustomer: (customer: Customer) => void;
  onViewOrder: (order: Order) => void;
}

export function CustomersSection({
  customers,
  orders,
  onSaveCustomer,
  onDeleteCustomer,
  onViewOrder,
}: CustomersSectionProps) {
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerWithMetrics | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const enriched = useMemo(
    () => computeCustomerMetrics(customers, orders),
    [customers, orders]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.phone} ${c.address}`.toLowerCase().includes(q);
    });
  }, [enriched, search]);

  const selectedCustomerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return orders.filter((o) => o.customerId === selectedCustomer.id);
  }, [selectedCustomer, orders]);

  const openModal = (cust?: Customer) => {
    if (cust) {
      setEditing(cust);
      setName(cust.name);
      setPhone(cust.phone);
      setAddress(cust.address);
      setNotes(cust.notes);
    } else {
      setEditing(null);
      setName('');
      setPhone('');
      setAddress('');
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || phone.trim().length < 6) return;
    setSaving(true);
    try {
      await onSaveCustomer({ name, phone, address, notes }, editing ?? undefined);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3 top-1/2 -translate-y-1/2">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, phone number, or address..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
          />
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-base">person_add</span>
          Add Customer
        </button>
      </div>

      {/* Customer Directory Table */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-3">Customer Name</th>
                <th className="py-3 px-3">Phone</th>
                <th className="py-3 px-3">Address</th>
                <th className="py-3 px-3 text-right">Total Orders</th>
                <th className="py-3 px-3 text-right">Total Purchase</th>
                <th className="py-3 px-3 text-right">Total Paid</th>
                <th className="py-3 px-3 text-right">Total Due</th>
                <th className="py-3 px-3">Last Order</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container-low/50">
                  <td className="py-3 px-3 font-bold text-on-surface">
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(c)}
                      className="text-primary hover:underline cursor-pointer"
                    >
                      {c.name}
                    </button>
                  </td>
                  <td className="py-3 px-3 tabular-nums text-on-surface-variant whitespace-nowrap">
                    {c.phone}
                  </td>
                  <td className="py-3 px-3 text-on-surface-variant max-w-[200px] truncate">
                    {c.address || '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold tabular-nums">
                    {c.totalOrders}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold tabular-nums">
                    {formatBDT(c.totalPurchaseAmount)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-secondary tabular-nums">
                    {formatBDT(c.totalPaid)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-bold tabular-nums ${
                      c.totalDue > 0 ? 'text-error' : 'text-on-surface-variant'
                    }`}
                  >
                    {formatBDT(c.totalDue)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap tabular-nums text-on-surface-variant">
                    {formatBDDate(c.lastOrderDate)}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(c)}
                        title="View Order History"
                        className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          history
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(c)}
                        title="Edit Customer"
                        className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomer(c)}
                        title="Delete Customer"
                        className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="py-12 text-center text-sm text-on-surface-variant"
                  >
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Order History Drawer */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-on-background/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="w-full max-w-lg h-full bg-surface-container-lowest border-l border-outline-variant/60 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/40 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-on-surface">
                  {selectedCustomer.name}
                </h3>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  {selectedCustomer.phone} • {selectedCustomer.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
                <div className="p-3 rounded-xl bg-surface-container-low">
                  <p className="text-on-surface-variant">Purchased</p>
                  <p className="font-bold text-sm text-on-surface mt-0.5">
                    {formatBDT(selectedCustomer.totalPurchaseAmount)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-low">
                  <p className="text-on-surface-variant">Total Paid</p>
                  <p className="font-bold text-sm text-secondary mt-0.5">
                    {formatBDT(selectedCustomer.totalPaid)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-low">
                  <p className="text-on-surface-variant">Total Due</p>
                  <p className="font-bold text-sm text-error mt-0.5">
                    {formatBDT(selectedCustomer.totalDue)}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-on-surface">
                  Order History ({selectedCustomerOrders.length})
                </h4>
                {selectedCustomerOrders.length === 0 ? (
                  <p className="text-xs text-on-surface-variant">
                    No orders linked to this customer yet.
                  </p>
                ) : (
                  selectedCustomerOrders.map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(null);
                        onViewOrder(ord);
                      }}
                      className="w-full text-left p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-primary tabular-nums">
                          {ord.invoiceNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${getOrderStatusBadgeClass(
                            ord.orderStatus
                          )}`}
                        >
                          {ord.orderStatus}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface truncate">
                        {ord.productSummary}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
                        <span>{formatBDDate(ord.orderDate)}</span>
                        <span>
                          Total: <strong className="text-on-surface">{formatBDT(ord.totalAmount)}</strong> •
                          Due: <strong className="text-error">{formatBDT(ord.dueAmount)}</strong>
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/60 p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-on-surface">
                {editing ? 'Edit Customer' : 'Add Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Address</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-outline-variant text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editing ? 'Update Customer' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
