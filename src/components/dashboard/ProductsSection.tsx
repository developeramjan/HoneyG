import { FormEvent, useMemo, useState } from 'react';
import {
  PRODUCT_STATUS_LIST,
  Product,
  ProductStatus,
  formatBDT,
} from '../../types/erp';
import { ProductInput } from '../../services/erpService';

interface ProductsSectionProps {
  products: Product[];
  deductRule: 'Order Confirmed' | 'Processing';
  onSaveProduct: (input: ProductInput, existing?: Product) => Promise<void>;
  onDeleteProduct: (product: Product) => void;
}

export function ProductsSection({
  products,
  deductRule,
  onSaveProduct,
  onDeleteProduct,
}: ProductsSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [purchaseCost, setPurchaseCost] = useState(0);
  const [sellingPrice, setSellingPrice] = useState(0);
  const [availableStock, setAvailableStock] = useState(0);
  const [stockSold, setStockSold] = useState(0);
  const [category, setCategory] = useState('Sundarban Honey');
  const [status, setStatus] = useState<ProductStatus>('Active');

  const openModal = (prod?: Product) => {
    if (prod) {
      setEditing(prod);
      setName(prod.name);
      setSku(prod.sku);
      setImageUrl(prod.imageUrl);
      setPurchaseCost(prod.purchaseCost);
      setSellingPrice(prod.sellingPrice);
      setAvailableStock(prod.availableStock);
      setStockSold(prod.stockSold);
      setCategory(prod.category);
      setStatus(prod.status);
    } else {
      setEditing(null);
      setName('');
      setSku(`MK-${Math.floor(100 + Math.random() * 900)}`);
      setImageUrl('./src/assets/images/hero_sundarban_honey_jar_1796013278937.jpg');
      setPurchaseCost(500);
      setSellingPrice(950);
      setAvailableStock(25);
      setStockSold(0);
      setCategory('Sundarban Honey');
      setStatus('Active');
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim()) return;
    setSaving(true);
    try {
      await onSaveProduct(
        {
          name,
          sku,
          imageUrl,
          purchaseCost,
          sellingPrice,
          availableStock,
          stockSold,
          category,
          status,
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
    return products.filter((p) => {
      if (q && !`${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      return true;
    });
  }, [products, search, statusFilter]);

  const inventoryValue = useMemo(
    () => products.reduce((s, p) => s + p.availableStock * p.purchaseCost, 0),
    [products]
  );

  const totalUnitsLeft = useMemo(
    () => products.reduce((s, p) => s + p.availableStock, 0),
    [products]
  );

  const totalUnitsSold = useMemo(
    () => products.reduce((s, p) => s + p.stockSold, 0),
    [products]
  );

  return (
    <div className="space-y-5">
      {/* Inventory Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Total Products</p>
          <p className="text-xl font-bold text-on-surface tabular-nums mt-1">
            {products.length}
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            Auto-deduct rule: {deductRule}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Stock Remaining</p>
          <p className="text-xl font-bold text-primary tabular-nums mt-1">
            {totalUnitsLeft.toLocaleString('en-IN')} units
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            Available across all SKUs
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">Total Stock Sold</p>
          <p className="text-xl font-bold text-secondary tabular-nums mt-1">
            {totalUnitsSold.toLocaleString('en-IN')} units
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            Synced from confirmed orders
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/50">
          <p className="text-xs font-semibold text-on-surface-variant">
            Inventory Cost Value
          </p>
          <p className="text-xl font-bold text-on-surface tabular-nums mt-1">
            {formatBDT(inventoryValue)}
          </p>
          <p className="text-[11px] text-on-surface-variant mt-0.5">
            Remaining stock × purchase cost
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <span className="material-symbols-outlined text-on-surface-variant text-lg absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name, SKU, category..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-medium"
          >
            <option value="ALL">All Statuses</option>
            {PRODUCT_STATUS_LIST.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-base">add</span>
          Add Product
        </button>
      </div>

      {/* Inventory Table */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-semibold border-b border-outline-variant/50">
                <th className="py-3 px-3">Product</th>
                <th className="py-3 px-3">SKU</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">Purchase Cost</th>
                <th className="py-3 px-3 text-right">Selling Price</th>
                <th className="py-3 px-3 text-right">Unit Profit</th>
                <th className="py-3 px-3 text-right">Stock Sold</th>
                <th className="py-3 px-3 text-right">Remaining</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {filtered.map((p) => {
                const margin = p.sellingPrice - p.purchaseCost;
                const lowStock = p.availableStock <= 10;
                return (
                  <tr key={p.id} className="hover:bg-surface-container-low/50">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-lg object-cover border border-outline-variant/40 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-primary-fixed/50 text-primary flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-lg">
                              inventory_2
                            </span>
                          </div>
                        )}
                        <span className="font-semibold text-on-surface">{p.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-on-surface-variant">{p.sku}</td>
                    <td className="py-3 px-3 text-on-surface-variant">{p.category}</td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {formatBDT(p.purchaseCost)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-primary tabular-nums">
                      {formatBDT(p.sellingPrice)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold tabular-nums ${
                        margin >= 0 ? 'text-secondary' : 'text-error'
                      }`}
                    >
                      {formatBDT(margin)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-on-surface-variant">
                      {p.stockSold}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-bold tabular-nums ${
                        lowStock ? 'text-error' : 'text-on-surface'
                      }`}
                    >
                      {p.availableStock}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          p.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : p.status === 'Out of Stock'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-stone-100 text-stone-700 border border-stone-300'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openModal(p)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(p)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]">delete</span>
                        </button>
                      </div>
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
                    No products found. Click "Add Product" to create your catalog.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-surface-container-lowest border border-outline-variant/60 p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-on-surface">
                {editing ? 'Edit Product' : 'Add New Product'}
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
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category *</label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Purchase Cost (৳) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={purchaseCost}
                    onChange={(e) => setPurchaseCost(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Selling Price (৳) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Available Stock *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={availableStock}
                    onChange={(e) =>
                      setAvailableStock(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock Sold</label>
                  <input
                    type="number"
                    min={0}
                    value={stockSold}
                    onChange={(e) => setStockSold(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductStatus)}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-sm"
                  >
                    {PRODUCT_STATUS_LIST.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Product Image URL
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or /src/assets/images/..."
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
                  {saving ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
