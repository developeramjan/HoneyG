import { useCallback, useMemo, useState } from 'react';
import { signOut, User } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { useErpData } from '../../hooks/useErpData';
import {
  BusinessSettings,
  CourierStatus,
  Customer,
  DashboardSection,
  ExpenseRecord,
  Order,
  OrderQuickFilter,
  OrderStatus,
  PaymentRecord,
  Product,
} from '../../types/erp';
import {
  CreateOrderInput,
  createOrder,
  CustomerInput,
  deleteCustomer,
  deleteExpense,
  deleteOrder,
  deletePaymentRecord,
  deleteProduct,
  ExpenseInput,
  ProductInput,
  RecordPaymentInput,
  recordPaymentForOrder,
  saveBusinessSettings,
  saveCustomer,
  saveExpense,
  saveProduct,
  seedInitialBusinessData,
  updateOrder,
  updateOrderCourier,
  updateOrderStatus,
} from '../../services/erpService';
import { Sidebar } from './Sidebar';
import { OverviewSection } from './OverviewSection';
import { OrdersSection } from './OrdersSection';
import { PaymentsSection } from './PaymentsSection';
import { CourierSection } from './CourierSection';
import { ProductsSection } from './ProductsSection';
import { CustomersSection } from './CustomersSection';
import { ExpensesSection } from './ExpensesSection';
import { FinanceSection } from './FinanceSection';
import { ReportsSection } from './ReportsSection';
import { SettingsSection } from './SettingsSection';
import { ConfirmDialog } from './ConfirmDialog';
import { MasterPasswordModal } from './MasterPasswordModal';
import {
  CourierModal,
  InvoicePrintModal,
  OrderDetailsDrawer,
  OrderFormModal,
  RecordPaymentModal,
  StatusUpdateModal,
} from './OrderModals';

interface DashboardAppProps {
  user: User;
  isSuperAdmin?: boolean;
  onOpenStorefront: () => void;
}

type ConfirmDeleteState =
  | { type: 'order'; item: Order; title: string; message: string }
  | { type: 'payment'; item: PaymentRecord; title: string; message: string }
  | { type: 'product'; item: Product; title: string; message: string }
  | { type: 'customer'; item: Customer; title: string; message: string }
  | { type: 'expense'; item: ExpenseRecord; title: string; message: string }
  | null;

interface ToastMessage {
  id: number;
  kind: 'success' | 'error';
  text: string;
}

const SECTION_META: Record<
  DashboardSection,
  { title: string; subtitle: string }
> = {
  dashboard: {
    title: 'Dashboard Overview',
    subtitle: 'Live business metrics, sales trends & order pipeline',
  },
  orders: {
    title: 'Order Management',
    subtitle: 'Create, track, invoice, and fulfill customer orders',
  },
  payments: {
    title: 'Payment Ledger',
    subtitle: 'Multi-installment payment collection, refunds & dues',
  },
  courier: {
    title: 'Courier & Delivery',
    subtitle: 'Dispatch tracking, parcel statuses & courier charges',
  },
  products: {
    title: 'Product Inventory',
    subtitle: 'SKUs, purchase costs, margins & automated stock sync',
  },
  customers: {
    title: 'Customer Directory',
    subtitle: 'Customer purchase history, paid totals & outstanding dues',
  },
  expenses: {
    title: 'Expense Management',
    subtitle: 'Track operational costs, courier bills, ads & receipts',
  },
  finance: {
    title: 'Finance & Accounting',
    subtitle: 'Accrual revenue, cash collections, COGS & Net Profit',
  },
  reports: {
    title: 'Reports & Analytics',
    subtitle: '12 business reports with date filters & CSV export',
  },
  settings: {
    title: 'Business Settings',
    subtitle: 'Store profile, invoice prefix, stock rules & courier URLs',
  },
};

export function DashboardApp({
  user,
  isSuperAdmin = false,
  onOpenStorefront,
}: DashboardAppProps) {
  const {
    products,
    customers,
    orders,
    payments,
    expenses,
    settings,
    loading,
    error,
  } = useErpData(user, isSuperAdmin);

  const [activeSection, setActiveSection] =
    useState<DashboardSection>('dashboard');
  const [orderQuickFilter, setOrderQuickFilter] = useState<
    OrderQuickFilter | undefined
  >(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Order modals & drawer state (store IDs so drawers always show live Firestore data)
  const [orderFormOpen, setOrderFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [viewingOrderId, setViewingOrderId] = useState<string | null>(null);
  const [statusModalOrderId, setStatusModalOrderId] = useState<string | null>(
    null
  );
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentModalOrderId, setPaymentModalOrderId] = useState<string | null>(
    null
  );
  const [courierModalOrderId, setCourierModalOrderId] = useState<string | null>(
    null
  );
  const [invoiceModalOrderId, setInvoiceModalOrderId] = useState<string | null>(
    null
  );

  // Delete confirmation dialog state
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Master password confirmation gate (prompted on every single ERP change)
  const [masterPrompt, setMasterPrompt] = useState<{
    actionLabel: string;
    resolve: (approved: boolean) => void;
  } | null>(null);

  const requireMasterApproval = useCallback((actionLabel: string) => {
    return new Promise<boolean>((resolve) => {
      setMasterPrompt({ actionLabel, resolve });
    });
  }, []);

  // Toast feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((kind: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4200);
  }, []);

  const changedBy = user.displayName || user.email || 'Admin';

  // Derive live objects from Firestore snapshots
  const viewingOrder = useMemo(
    () => orders.find((o) => o.id === viewingOrderId) ?? null,
    [orders, viewingOrderId]
  );
  const viewingOrderPayments = useMemo(
    () =>
      viewingOrder
        ? payments.filter((p) => p.orderId === viewingOrder.id)
        : [],
    [payments, viewingOrder]
  );
  const statusModalOrder = useMemo(
    () => orders.find((o) => o.id === statusModalOrderId) ?? null,
    [orders, statusModalOrderId]
  );
  const paymentModalOrder = useMemo(
    () => orders.find((o) => o.id === paymentModalOrderId) ?? null,
    [orders, paymentModalOrderId]
  );
  const courierModalOrder = useMemo(
    () => orders.find((o) => o.id === courierModalOrderId) ?? null,
    [orders, courierModalOrderId]
  );
  const invoiceModalOrder = useMemo(
    () => orders.find((o) => o.id === invoiceModalOrderId) ?? null,
    [orders, invoiceModalOrderId]
  );

  // Count pending orders for Sidebar badge
  const pendingCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.orderStatus === 'New Order' ||
          o.orderStatus === 'Processing' ||
          o.orderStatus === 'Ready for Courier'
      ).length,
    [orders]
  );

  // Compute next sequential invoice number
  const nextInvoiceNumber = useMemo(() => {
    const prefix = (settings.invoicePrefix || 'MK').trim() || 'MK';
    let maxNum = 1000;
    for (const o of orders) {
      const match = o.invoiceNumber.match(/(\d+)$/);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (Number.isFinite(parsed) && parsed > maxNum) {
          maxNum = parsed;
        }
      }
    }
    return `${prefix}-${maxNum + 1}`;
  }, [orders, settings.invoicePrefix]);

  // Navigation helpers
  const handleNavigateWithFilter = (
    section: DashboardSection,
    filter?: OrderQuickFilter
  ) => {
    setActiveSection(section);
    if (section === 'orders') {
      setOrderQuickFilter(filter);
    }
  };

  const openCreateOrderModal = () => {
    setEditingOrder(null);
    setOrderFormOpen(true);
  };

  const openEditOrderModal = (order: Order) => {
    setEditingOrder(order);
    setOrderFormOpen(true);
  };

  const openPaymentModal = (order: Order | null) => {
    setPaymentModalOrderId(order?.id ?? null);
    setPaymentModalOpen(true);
  };

  // CRUD Handlers (every mutation requires fresh Master Password verification)
  const handleSubmitOrder = async (
    data: CreateOrderInput,
    existing?: Order | null
  ) => {
    const approved = await requireMasterApproval(
      existing
        ? `অর্ডার ${data.invoiceNumber} আপডেট করুন`
        : `নতুন অর্ডার ${data.invoiceNumber} তৈরি করুন`
    );
    if (!approved) {
      throw new Error('মাস্টার পাসওয়ার্ড যাচাই বাতিল করা হয়েছে।');
    }
    try {
      if (existing) {
        await updateOrder(
          existing,
          changedBy,
          data,
          products,
          settings.deductStockOnStatus
        );
        notify('success', `Order ${data.invoiceNumber} updated.`);
      } else {
        await createOrder(
          user.uid,
          changedBy,
          data,
          products,
          settings.deductStockOnStatus
        );
        notify('success', `Order ${data.invoiceNumber} created.`);
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to save order.'
      );
      throw err;
    }
  };

  const handleConfirmStatusUpdate = async (
    order: Order,
    newStatus: OrderStatus,
    note: string
  ) => {
    const approved = await requireMasterApproval(
      `${order.invoiceNumber} স্ট্যাটাস পরিবর্তন (${newStatus})`
    );
    if (!approved) {
      throw new Error('মাস্টার পাসওয়ার্ড যাচাই বাতিল করা হয়েছে।');
    }
    try {
      await updateOrderStatus(
        order,
        newStatus,
        note,
        changedBy,
        products,
        settings.deductStockOnStatus
      );
      notify('success', `${order.invoiceNumber} moved to ${newStatus}.`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to update status.'
      );
      throw err;
    }
  };

  const handleConfirmPayment = async (
    order: Order,
    input: RecordPaymentInput
  ) => {
    const approved = await requireMasterApproval(
      `${order.invoiceNumber} পেমেন্ট রেকর্ড (${input.paymentType})`
    );
    if (!approved) {
      throw new Error('মাস্টার পাসওয়ার্ড যাচাই বাতিল করা হয়েছে।');
    }
    try {
      const existingOrderPayments = payments.filter(
        (p) => p.orderId === order.id
      );
      await recordPaymentForOrder(order, existingOrderPayments, input);
      notify(
        'success',
        `${input.paymentType} payment recorded for ${order.invoiceNumber}.`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to record payment.'
      );
      throw err;
    }
  };

  const handleConfirmCourier = async (
    order: Order,
    payload: {
      courierName: string;
      trackingId: string;
      courierCharge: number;
      courierStatus: CourierStatus;
      dispatchDate: string;
      deliveryDate: string;
      deliveryNotes: string;
      syncOrderStatus: boolean;
    }
  ) => {
    const approved = await requireMasterApproval(
      `${order.invoiceNumber} কুরিয়ার তথ্য আপডেট`
    );
    if (!approved) {
      throw new Error('মাস্টার পাসওয়ার্ড যাচাই বাতিল করা হয়েছে।');
    }
    try {
      await updateOrderCourier(order, payload, changedBy);
      notify(
        'success',
        `Courier updated for ${order.invoiceNumber} (${payload.courierStatus}).`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to update courier.'
      );
      throw err;
    }
  };

  const handleSaveProduct = async (
    input: ProductInput,
    existing?: Product
  ) => {
    const approved = await requireMasterApproval(
      existing
        ? `পণ্য "${input.name}" আপডেট করুন`
        : `নতুন পণ্য "${input.name}" যোগ করুন`
    );
    if (!approved) {
      throw new Error('মাস্টার পাসওয়ার্ড যাচাই বাতিল করা হয়েছে।');
    }
    try {
      await saveProduct(user.uid, input, existing);
      notify(
        'success',
        existing ? `Product "${input.name}" updated.` : `Product "${input.name}" added.`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to save product.'
      );
      throw err;
    }
  };

  const handleSaveCustomer = async (
    input: CustomerInput,
    existing?: Customer
  ) => {
    const approved = await requireMasterApproval(
      existing
        ? `গ্রাহক "${input.name}" তথ্য আপডেট করুন`
        : `নতুন গ্রাহক "${input.name}" যোগ করুন`
    );
    if (!approved) {
      throw new Error('মাস্টার পাসওয়ার্ড যাচাই বাতিল করা হয়েছে।');
    }
    try {
      await saveCustomer(user.uid, input, existing);
      notify(
        'success',
        existing ? `Customer "${input.name}" updated.` : `Customer "${input.name}" added.`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to save customer.'
      );
      throw err;
    }
  };

  const handleSaveExpense = async (
    input: ExpenseInput,
    existing?: ExpenseRecord
  ) => {
    const approved = await requireMasterApproval(
      existing
        ? `খরচ "${input.title}" আপডেট করুন`
        : `নতুন খরচ "${input.title}" যোগ করুন`
    );
    if (!approved) {
      throw new Error('মাস্টার পাসওয়ার্ড যাচাই বাতিল করা হয়েছে।');
    }
    try {
      await saveExpense(user.uid, input, existing);
      notify(
        'success',
        existing ? `Expense "${input.title}" updated.` : `Expense "${input.title}" recorded.`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to save expense.'
      );
      throw err;
    }
  };

  const handleSaveSettings = async (
    next: Omit<BusinessSettings, 'id' | 'ownerUid' | 'updatedAt'>
  ) => {
    const approved = await requireMasterApproval('বিজনেস সেটিংস পরিবর্তন করুন');
    if (!approved) {
      throw new Error('মাস্টার পাসওয়ার্ড যাচাই বাতিল করা হয়েছে।');
    }
    try {
      await saveBusinessSettings(user.uid, next);
      notify('success', 'Business settings saved.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
      throw err;
    }
  };

  const handleSeedSampleData = async () => {
    if (seeding) return;
    const approved = await requireMasterApproval('ডেটাবেসে স্যাম্পল ডেটা লোড করুন');
    if (!approved) return;
    setSeeding(true);
    try {
      await seedInitialBusinessData(user.uid, changedBy);
      notify(
        'success',
        'Sample products, customers, orders, payments & expenses loaded to database.'
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to load sample data.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleExecuteDelete = async () => {
    if (!confirmDelete) return;
    const approved = await requireMasterApproval(
      `ডিলিট নিশ্চিত করুন: ${confirmDelete.title}`
    );
    if (!approved) return;
    setDeleteBusy(true);
    try {
      if (confirmDelete.type === 'order') {
        const orderPayments = payments.filter(
          (p) => p.orderId === confirmDelete.item.id
        );
        await deleteOrder(confirmDelete.item, orderPayments, products);
        if (viewingOrderId === confirmDelete.item.id) setViewingOrderId(null);
        notify('success', `Order ${confirmDelete.item.invoiceNumber} deleted.`);
      } else if (confirmDelete.type === 'payment') {
        const parentOrder = orders.find(
          (o) => o.id === confirmDelete.item.orderId
        );
        const orderPayments = payments.filter(
          (p) => p.orderId === confirmDelete.item.orderId
        );
        await deletePaymentRecord(
          confirmDelete.item,
          parentOrder,
          orderPayments
        );
        notify('success', 'Payment entry deleted and order balance updated.');
      } else if (confirmDelete.type === 'product') {
        await deleteProduct(confirmDelete.item.id);
        notify('success', `Product "${confirmDelete.item.name}" deleted.`);
      } else if (confirmDelete.type === 'customer') {
        await deleteCustomer(confirmDelete.item.id);
        notify('success', `Customer "${confirmDelete.item.name}" deleted.`);
      } else if (confirmDelete.type === 'expense') {
        await deleteExpense(confirmDelete.item.id);
        notify('success', `Expense "${confirmDelete.item.title}" deleted.`);
      }
      setConfirmDelete(null);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Delete action failed.'
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Sign-out failed.'
      );
    }
  };

  const currentMeta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Left Sidebar (hidden during invoice print) */}
      <div className="print:hidden">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={(sec) => {
            setActiveSection(sec);
            if (sec !== 'orders') setOrderQuickFilter(undefined);
          }}
          businessName={settings.businessName}
          user={user}
          onSignOut={handleSignOut}
          onOpenStorefront={onOpenStorefront}
          pendingCount={pendingCount}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
      </div>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col print:hidden">
        {/* Contextual Sticky Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface-container-lowest/95 backdrop-blur-sm border-b border-outline-variant/50 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-outline-variant/60 text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">menu</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-on-surface-variant">
                <span>{settings.businessName}</span>
                <span>/</span>
                <span className="text-primary">{currentMeta.title}</span>
              </div>
              <h1 className="font-display text-base sm:text-lg font-bold text-on-surface truncate leading-tight">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openPaymentModal(null)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-base text-secondary">
                payments
              </span>
              <span>Record Payment</span>
            </button>
            <button
              type="button"
              onClick={openCreateOrderModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <span className="material-symbols-outlined text-lg">add</span>
              <span>New Order</span>
            </button>
          </div>
        </header>

        {/* Error Alert Banner */}
        {error && (
          <div className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium flex items-center gap-2">
            <span className="material-symbols-outlined text-base shrink-0">
              error
            </span>
            <span className="break-all">{error}</span>
          </div>
        )}

        {/* Active Workspace Section */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {loading ? (
            <div className="space-y-6 animate-pulse">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-24 rounded-2xl bg-surface-container-low border border-outline-variant/40"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 h-72 rounded-2xl bg-surface-container-low border border-outline-variant/40" />
                <div className="h-72 rounded-2xl bg-surface-container-low border border-outline-variant/40" />
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <OverviewSection
                  orders={orders}
                  payments={payments}
                  expenses={expenses}
                  onNavigateWithFilter={handleNavigateWithFilter}
                  onCreateOrder={openCreateOrderModal}
                  onViewOrder={(order) => setViewingOrderId(order.id)}
                  onSeedSampleData={handleSeedSampleData}
                  seeding={seeding}
                />
              )}

              {activeSection === 'orders' && (
                <OrdersSection
                  orders={orders}
                  couriers={settings.couriers}
                  initialFilter={orderQuickFilter}
                  onClearInitialFilter={() => setOrderQuickFilter(undefined)}
                  onCreateOrder={openCreateOrderModal}
                  onViewOrder={(order) => setViewingOrderId(order.id)}
                  onEditOrder={openEditOrderModal}
                  onUpdateStatus={(order) => setStatusModalOrderId(order.id)}
                  onRecordPayment={(order) => openPaymentModal(order)}
                  onEditCourier={(order) => setCourierModalOrderId(order.id)}
                  onPrintInvoice={(order) => setInvoiceModalOrderId(order.id)}
                  onDeleteOrder={(order) =>
                    setConfirmDelete({
                      type: 'order',
                      item: order,
                      title: `Delete Order ${order.invoiceNumber}?`,
                      message:
                        'This will permanently delete the order and its linked payment records, and restore stock if previously deducted.',
                    })
                  }
                />
              )}

              {activeSection === 'payments' && (
                <PaymentsSection
                  payments={payments}
                  orders={orders}
                  onRecordPayment={(order) => openPaymentModal(order)}
                  onDeletePayment={(payment) =>
                    setConfirmDelete({
                      type: 'payment',
                      item: payment,
                      title: `Delete Payment for ${payment.invoiceNumber}?`,
                      message:
                        'Deleting this ledger entry will automatically recalculate the parent order paid amount, remaining due, and payment status.',
                    })
                  }
                  onViewOrder={(order) => setViewingOrderId(order.id)}
                />
              )}

              {activeSection === 'courier' && (
                <CourierSection
                  orders={orders}
                  couriers={settings.couriers}
                  onEditCourier={(order) => setCourierModalOrderId(order.id)}
                  onViewOrder={(order) => setViewingOrderId(order.id)}
                />
              )}

              {activeSection === 'products' && (
                <ProductsSection
                  products={products}
                  deductRule={settings.deductStockOnStatus}
                  onSaveProduct={handleSaveProduct}
                  onDeleteProduct={(product) =>
                    setConfirmDelete({
                      type: 'product',
                      item: product,
                      title: `Delete Product "${product.name}"?`,
                      message:
                        'Existing historical orders will keep their snapshot line items, but this SKU will be removed from your active inventory catalog.',
                    })
                  }
                />
              )}

              {activeSection === 'customers' && (
                <CustomersSection
                  customers={customers}
                  orders={orders}
                  onSaveCustomer={handleSaveCustomer}
                  onDeleteCustomer={(customer) =>
                    setConfirmDelete({
                      type: 'customer',
                      item: customer,
                      title: `Delete Customer "${customer.name}"?`,
                      message:
                        'This removes the customer directory profile. Existing orders remain preserved in your order ledger.',
                    })
                  }
                  onViewOrder={(order) => setViewingOrderId(order.id)}
                />
              )}

              {activeSection === 'expenses' && (
                <ExpensesSection
                  expenses={expenses}
                  onSaveExpense={handleSaveExpense}
                  onDeleteExpense={(expense) =>
                    setConfirmDelete({
                      type: 'expense',
                      item: expense,
                      title: `Delete Expense "${expense.title}"?`,
                      message:
                        'Removing this expense will immediately recalculate Total Expenses and Net Profit across Finance and Reports.',
                    })
                  }
                />
              )}

              {activeSection === 'finance' && (
                <FinanceSection
                  orders={orders}
                  payments={payments}
                  expenses={expenses}
                />
              )}

              {activeSection === 'reports' && (
                <ReportsSection
                  orders={orders}
                  payments={payments}
                  expenses={expenses}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsSection
                  settings={settings}
                  onSaveSettings={handleSaveSettings}
                  onSeedSampleData={handleSeedSampleData}
                  seeding={seeding}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <OrderFormModal
        open={orderFormOpen}
        editingOrder={editingOrder}
        products={products}
        customers={customers}
        settings={settings}
        nextInvoiceNumber={nextInvoiceNumber}
        onClose={() => {
          setOrderFormOpen(false);
          setEditingOrder(null);
        }}
        onSubmit={handleSubmitOrder}
      />

      <OrderDetailsDrawer
        order={viewingOrder}
        orderPayments={viewingOrderPayments}
        settings={settings}
        onClose={() => setViewingOrderId(null)}
        onUpdateStatus={(order) => setStatusModalOrderId(order.id)}
        onRecordPayment={(order) => openPaymentModal(order)}
        onEditCourier={(order) => setCourierModalOrderId(order.id)}
        onPrintInvoice={(order) => setInvoiceModalOrderId(order.id)}
      />

      <StatusUpdateModal
        order={statusModalOrder}
        deductRule={settings.deductStockOnStatus}
        onClose={() => setStatusModalOrderId(null)}
        onConfirm={handleConfirmStatusUpdate}
      />

      {paymentModalOpen && (
        <RecordPaymentModal
          order={paymentModalOrder}
          orders={orders}
          onClose={() => {
            setPaymentModalOpen(false);
            setPaymentModalOrderId(null);
          }}
          onConfirm={handleConfirmPayment}
        />
      )}

      <CourierModal
        order={courierModalOrder}
        settings={settings}
        onClose={() => setCourierModalOrderId(null)}
        onConfirm={handleConfirmCourier}
      />

      <InvoicePrintModal
        order={invoiceModalOrder}
        settings={settings}
        onClose={() => setInvoiceModalOrderId(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title ?? ''}
        message={confirmDelete?.message ?? ''}
        confirmLabel="Delete"
        danger
        busy={deleteBusy}
        onConfirm={handleExecuteDelete}
        onCancel={() => !deleteBusy && setConfirmDelete(null)}
      />

      <MasterPasswordModal
        open={Boolean(masterPrompt)}
        actionLabel={masterPrompt?.actionLabel ?? ''}
        onApprove={() => {
          const resolve = masterPrompt?.resolve;
          setMasterPrompt(null);
          resolve?.(true);
        }}
        onCancel={() => {
          const resolve = masterPrompt?.resolve;
          setMasterPrompt(null);
          resolve?.(false);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2.5 print:hidden ${
            toast.kind === 'success'
              ? 'bg-secondary text-on-secondary border-secondary'
              : 'bg-error text-on-error border-error'
          }`}
        >
          <span className="material-symbols-outlined text-lg shrink-0">
            {toast.kind === 'success' ? 'check_circle' : 'error'}
          </span>
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
