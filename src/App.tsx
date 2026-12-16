import { lazy, Suspense, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { BOOTSTRAPPED_ADMIN_EMAIL } from './services/erpService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { StorefrontView } from './components/StorefrontView';

const DashboardApp = lazy(() =>
  import('./components/dashboard/DashboardApp').then((mod) => ({
    default: mod.DashboardApp,
  }))
);

function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash.toLowerCase().startsWith('#admin') ||
    window.location.pathname.toLowerCase().startsWith('/admin')
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [viewMode, setViewMode] = useState<'storefront' | 'admin'>(() =>
    isAdminRoute() ? 'admin' : 'storefront'
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function verifyAdmin() {
      if (!user) {
        setIsAuthorizedAdmin(false);
        setAdminCheckLoading(false);
        return;
      }

      if (user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAuthorizedAdmin(true);
        setAdminCheckLoading(false);
        return;
      }

      setAdminCheckLoading(true);
      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        if (!cancelled) {
          setIsAuthorizedAdmin(user.emailVerified && adminSnap.exists());
        }
      } catch {
        if (!cancelled) {
          setIsAuthorizedAdmin(false);
        }
      } finally {
        if (!cancelled) {
          setAdminCheckLoading(false);
        }
      }
    }

    verifyAdmin();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    const onHashChange = () => {
      setViewMode(isAdminRoute() ? 'admin' : 'storefront');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdminPortal = () => {
    setViewMode('admin');
    if (typeof window !== 'undefined' && window.location.hash !== '#admin') {
      window.history.replaceState(null, '', '#admin');
    }
    window.scrollTo({ top: 0 });
  };

  const openStorefront = () => {
    setViewMode('storefront');
    if (typeof window !== 'undefined' && window.location.hash === '#admin') {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    window.scrollTo({ top: 0 });
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore sign-out error
    }
  };

  return (
    <ErrorBoundary>
      {viewMode === 'storefront' ? (
        <StorefrontView
          isAuthorizedAdmin={isAuthorizedAdmin}
          onOpenAdmin={openAdminPortal}
        />
      ) : authLoading || adminCheckLoading ? (
        <AuthGate loading onOpenStorefront={openStorefront} />
      ) : !user ? (
        <AuthGate loading={false} onOpenStorefront={openStorefront} />
      ) : !isAuthorizedAdmin ? (
        <AuthGate
          loading={false}
          unauthorizedEmail={user.email ?? 'Unknown Account'}
          onSignOut={handleSignOut}
          onOpenStorefront={openStorefront}
        />
      ) : (
        <Suspense fallback={<AuthGate loading onOpenStorefront={openStorefront} />}>
          <DashboardApp user={user} onOpenStorefront={openStorefront} />
        </Suspense>
      )}
    </ErrorBoundary>
  );
}
