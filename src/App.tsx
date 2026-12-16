import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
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
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [verificationCheckTick, setVerificationCheckTick] = useState(0);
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
        setIsSuperAdmin(false);
        setNeedsVerification(false);
        setAdminCheckLoading(false);
        return;
      }

      if (!user.emailVerified) {
        setIsAuthorizedAdmin(false);
        setIsSuperAdmin(false);
        setNeedsVerification(true);
        setAdminCheckLoading(false);
        return;
      }

      setNeedsVerification(false);
      setAdminCheckLoading(true);

      try {
        // Server-side role verification via Firestore Security Rules (zero credentials in client code)
        let superAdmin = false;
        try {
          await getDocs(query(collection(db, 'admins'), limit(1)));
          superAdmin = true;
        } catch {
          superAdmin = false;
        }

        if (superAdmin) {
          if (!cancelled) {
            setIsSuperAdmin(true);
            setIsAuthorizedAdmin(true);
          }
          return;
        }

        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        if (!cancelled) {
          setIsSuperAdmin(false);
          setIsAuthorizedAdmin(adminSnap.exists());
        }
      } catch {
        if (!cancelled) {
          setIsSuperAdmin(false);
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
  }, [user, verificationCheckTick]);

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

  const handleRefreshVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setUser(auth.currentUser);
      setVerificationCheckTick((n) => n + 1);
    } catch {
      // ignore reload failure
    }
  }, []);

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
      ) : needsVerification ? (
        <AuthGate
          loading={false}
          unverifiedUser={user}
          onRefreshVerification={handleRefreshVerification}
          onSignOut={handleSignOut}
          onOpenStorefront={openStorefront}
        />
      ) : !isAuthorizedAdmin ? (
        <AuthGate
          loading={false}
          unauthorizedEmail={user.email ?? 'Unknown Account'}
          onSignOut={handleSignOut}
          onOpenStorefront={openStorefront}
        />
      ) : (
        <Suspense fallback={<AuthGate loading onOpenStorefront={openStorefront} />}>
          <DashboardApp
            user={user}
            isSuperAdmin={isSuperAdmin}
            onOpenStorefront={openStorefront}
          />
        </Suspense>
      )}
    </ErrorBoundary>
  );
}
