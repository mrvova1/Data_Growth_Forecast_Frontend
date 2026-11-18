import type { ReactNode } from 'react';
import { Spinner } from 'react-bootstrap';
import { useLocation } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import { BottomNav } from './BottomNav';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { pathname } = useLocation();
  const isFeedPage = pathname.startsWith('/feed');
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const loading = useAppSelector((state) => state.services.loadingCount > 0 || state.auth.loading);

  return (
    <div className="phone-shell">
      <header className="app-topline">
        <div className="brand-mark" aria-hidden="true">DG</div>
        <div>
          <div className="brand-name">DATA GROWTH</div>
          <div className="brand-subtitle">ПРОГНОЗ ОБЪЁМА ДАННЫХ</div>
        </div>
        <span className="guest-chip">{isAuthenticated ? (user?.username ?? 'ПОЛЬЗОВАТЕЛЬ') : 'ГОСТЬ'}</span>
      </header>
      <main className={isFeedPage ? 'app-screen app-screen--feed' : 'app-screen'}>
        {children}
      </main>
      {loading && (
        <div className="request-overlay" role="status" aria-live="polite">
          <Spinner animation="border" />
          <span>Выполняется запрос к сервису…</span>
        </div>
      )}
      <BottomNav disabled={loading} />
    </div>
  );
}
