import { FormEvent, useMemo, useState } from 'react';
import {
  EXPENSE_CATEGORY_LIST,
  ExpenseCategory,
  ExpenseRecord,
  PAYMENT_METHOD_LIST,
  PaymentMethod,
  exportToCSV,
  formatBDDate,
  formatBDT,
  todayISO,
} from '../../types/erp';
import { ExpenseInput } from '../../services/erpService';

interface ExpensesSectionProps {
  expenses: ExpenseRecord[];
  onSaveExpense: (input: ExpenseInput, existing?: ExpenseRecord) => Promise<void>;
  onDeleteExpense: (expense: ExpenseRecord) => void;
}

export function ExpensesSection({
  expenses,
  onSaveExpense,
  onDeleteExpense,
}: ExpensesSectionProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Advertising Expense');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [notes, setNotes] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');

  const openModal = (exp?: ExpenseRecord) => {
    if (exp) {
      setEditing(exp);
      setTitle(exp.title);
      setCategory(exp.category);
      setAmount(exp.amount);
      setDate(exp.date);
      setPaymentMethod(exp.paymentMethod);
      setNotes(exp.notes);
      setReceiptUrl(exp.receiptUrl);
    } else {
      setEditing(null);
      setTitle('');
      setCategory('Advertising Expense');
      setAmount(0);
      setDate(todayISO());
      setPaymentMethod('Cash');
      setNotes('');
      setReceiptUrl('');
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0) return;
    setSaving(true);
    try {
      await onSaveExpense(
        {
          title,
          category,
          amount,
          date,
          paymentMethod,
          notes,
          receiptUrl,
        },
        editing ?? undefined
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (q && !`${e.title} ${e.category} ${e.notes} ${e.paymentMethod}`.toLowerCase().includes(q)) {
        return false;
      }
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    });
  }, [expenses, search, categoryFilter, dateFrom, dateTo]);

  const byCategory = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    EXPENSE_CATEGORY_LIST.forEach((c) => map.set(c, 0));
    filtered.forEach((e) => {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    });
    return map;
  }, [filtered]);

  const totalFiltered = useMemo(
    () => filtered.reduce((s, e) => s + e.amount, 0),
    [filtered]
  );

  const handleExport = () => {
    exportToCSV(
      `expenses-${todayISO()}.csv`,
      ['Date', 'Title', 'Category', 'Amount (BDT)', 'Payment Method', 'Notes', 'Receipt URL'],
      filtered.map((e) => [
        e.date,
        e.title,
        e.category,
        e.amount,
        e.paymentMethod,
        e.notes,
        e.receiptUrl,
      ])
    );
  };

  const isSafeHttpUrl = (url: string) =>
    url.startsWith('https://') || url.startsWith('http://');

  return (
    <div className="space-y-5">
      {/* Category Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-3">
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          className="text-left p-3.5 rounded-2xl bg-primary text-on-primary cursor-pointer"
        >
          <p className="text-[11px] font-semibold opacity-90">Total Expenses</p>
          <p className="text-lg font-bold tabular-nums mt-1">
            {formatBDT(totalFiltered)}
          </p>
        </button>
        {EXPENSE_CATEGORY_LIST.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat === categoryFilter ? 'ALL' : cat)}
            className={`text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
              categoryFilter === cat
                ? 'bg-primary-fixed/50 border-primary'
                : 'bg-surface-container-lowest border-outline-variant/50 hover:border-primary/40'
            }`}
          >
            <p className="text-[11px] font-semibold text-on-surface-variant truncate">
              {cat}
            </p>
            <p className="text-base font-bold text-on-surface tabular-nums mt-1">
              {formatBDT(byCategory.get(cat) ?? 0)}
            </p>
          </button>
        ))}
      </div>

      {/* Filters & Actions */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expense title or notes..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium"
          >
            <option value="ALL">All Categories</option>
            {EXPENSE_CATEGORY_LIST.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
          />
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
            onClick={() => openModal()}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base">add</span>
            Add Expense
          </button>
        </div>
      </div>

      {/* Expense Ledger Table */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Expense Title</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Method</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-3">Notes</th>
                <th className="py-3 px-3">Receipt</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-surface-container-low/50">
                  <td className="py-3 px-3 whitespace-nowrap tabular-nums text-on-surface-variant">
                    {formatBDDate(e.date)}
                  </td>
                  <td className="py-3 px-3 font-semibold text-on-surface">{e.title}</td>
                  <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap">
                    {e.category}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">{e.paymentMethod}</td>
                  <td className="py-3 px-3 text-right font-bold text-error tabular-nums whitespace-nowrap">
                    {formatBDT(e.amount)}
                  </td>
                  <td className="py-3 px-3 text-on-surface-variant max-w-[200px] truncate">
                    {e.notes || '—'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {e.receiptUrl && isSafeHttpUrl(e.receiptUrl) ? (
                      <a
                        href={e.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary font-semibold hover:underline inline-flex items-center gap-0.5"
                      >
                        View
                        <span className="material-symbols-outlined text-xs">open_in_new</span>
                      </a>
                    ) : (
                      <span className="text-outline">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openModal(e)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[17px]">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(e)}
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
                    colSpan={8}
                    className="py-12 text-center text-sm text-on-surface-variant"
                  >
                    No expenses recorded for this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Expense Modal */}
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
                {editing ? 'Edit Expense' : 'Record New Expense'}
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
                <label className="block text-xs font-semibold mb-1">Expense Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Facebook Ads Boost"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs font-medium"
                  >
                    {EXPENSE_CATEGORY_LIST.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Amount (৳) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-bold tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                  >
                    {PAYMENT_METHOD_LIST.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Receipt / Attachment URL (optional)
                </label>
                <input
                  type="url"
                  value={receiptUrl}
                  onChange={(e) => setReceiptUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Notes</label>
                <textarea
                  rows={2}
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
                  {saving ? 'Saving...' : editing ? 'Update Expense' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
