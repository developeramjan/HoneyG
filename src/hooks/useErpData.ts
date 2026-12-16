import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BusinessSettings,
  Customer,
  DEFAULT_SETTINGS_BASE,
  ExpenseRecord,
  Order,
  PaymentRecord,
  Product,
} from '../types/erp';

import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  STOREFRONT_OWNER_UID,
} from '../services/erpService';

export interface ErpDataState {
  products: Product[];
  customers: Customer[];
  orders: Order[];
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  settings: BusinessSettings;
  loading: boolean;
  error: string | null;
}

export function useErpData(user: User | null): ErpDataState {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>({
    id: 'default',
    ownerUid: user?.uid ?? '',
    ...DEFAULT_SETTINGS_BASE,
  });
  const [loadingMap, setLoadingMap] = useState({
    products: true,
    customers: true,
    orders: true,
    payments: true,
    expenses: true,
    settings: true,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setProducts([]);
      setCustomers([]);
      setOrders([]);
      setPayments([]);
      setExpenses([]);
      setError(null);
      return;
    }

    const uid = user.uid;
    const includePublicStorefront =
      user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL;
    const ownerFilterValues = includePublicStorefront
      ? [uid, STOREFRONT_OWNER_UID]
      : [uid];

    setError(null);
    setLoadingMap({
      products: true,
      customers: true,
      orders: true,
      payments: true,
      expenses: true,
      settings: true,
    });

    const onSubError = (path: string) => (err: unknown) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : String(wrapped));
      }
      setLoadingMap((prev) => ({ ...prev, [path]: false }));
    };

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), where('ownerUid', '==', uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setProducts(list);
        setLoadingMap((prev) => ({ ...prev, products: false }));
      },
      onSubError('products')
    );

    const customersQuery = includePublicStorefront
      ? query(
          collection(db, 'customers'),
          where('ownerUid', 'in', ownerFilterValues)
        )
      : query(collection(db, 'customers'), where('ownerUid', '==', uid));

    const unsubCustomers = onSnapshot(
      customersQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setCustomers(list);
        setLoadingMap((prev) => ({ ...prev, customers: false }));
      },
      onSubError('customers')
    );

    const ordersQuery = includePublicStorefront
      ? query(
          collection(db, 'orders'),
          where('ownerUid', 'in', ownerFilterValues)
        )
      : query(collection(db, 'orders'), where('ownerUid', '==', uid));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || ''));
        setOrders(list);
        setLoadingMap((prev) => ({ ...prev, orders: false }));
      },
      onSubError('orders')
    );

    const unsubPayments = onSnapshot(
      query(collection(db, 'payments'), where('ownerUid', '==', uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))
          .sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || ''));
        setPayments(list);
        setLoadingMap((prev) => ({ ...prev, payments: false }));
      },
      onSubError('payments')
    );

    const unsubExpenses = onSnapshot(
      query(collection(db, 'expenses'), where('ownerUid', '==', uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ExpenseRecord, 'id'>) }))
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setExpenses(list);
        setLoadingMap((prev) => ({ ...prev, expenses: false }));
      },
      onSubError('expenses')
    );

    const unsubSettings = onSnapshot(
      query(collection(db, 'settings'), where('ownerUid', '==', uid)),
      (snap) => {
        if (!snap.empty) {
          const d = snap.docs[0];
          setSettings({
            id: d.id,
            ...(d.data() as Omit<BusinessSettings, 'id'>),
          });
        } else {
          setSettings({
            id: `biz_${uid}`,
            ownerUid: uid,
            ...DEFAULT_SETTINGS_BASE,
          });
        }
        setLoadingMap((prev) => ({ ...prev, settings: false }));
      },
      onSubError('settings')
    );

    return () => {
      unsubProducts();
      unsubCustomers();
      unsubOrders();
      unsubPayments();
      unsubExpenses();
      unsubSettings();
    };
  }, [user]);

  const loading = Object.values(loadingMap).some(Boolean);

  return {
    products,
    customers,
    orders,
    payments,
    expenses,
    settings,
    loading,
    error,
  };
}
