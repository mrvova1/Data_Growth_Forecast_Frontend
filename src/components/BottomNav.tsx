import { useState } from 'react';
import axios from 'axios';
import { Alert, Nav, Spinner } from 'react-bootstrap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { resetFilters } from '../store/filtersSlice';
import { authRequestFailed, authRequestFinished, authRequestStarted, logoutSucceeded } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearPrivateServices } from '../store/servicesSlice';
import { IS_STATIC_DEMO } from '../config/runtime';

interface BottomNavProps {
  disabled?: boolean;
}

export function BottomNav({ disabled = false }: BottomNavProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isAuthenticated, loading: authLoading, error: authError } = useAppSelector((state) => state.auth);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const feedActive = pathname.startsWith('/feed');
  const tileActive = pathname.startsWith('/tile');
  const addActive = pathname.startsWith('/add');
  const loginActive = pathname.startsWith('/login');

  const logout = async () => {
    if (authLoading) return;
    dispatch(authRequestStarted());
    setLogoutError(null);
    try {
      // FastAPI deletes session:<session_id> from Redis and clears its HttpOnly cookie.
      await authApi.logout();
      dispatch(logoutSucceeded());
      dispatch(resetFilters());
      dispatch(clearPrivateServices());
      navigate('/feed', { replace: true });
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (typeof error.response?.data?.detail === 'string' ? error.response.data.detail : error.message)
        : 'Не удалось завершить серверную сессию.';
      // Keep the creator state if backend did not confirm logout; the cookie may still be valid.
      dispatch(authRequestFailed(message));
      setLogoutError(message);
    } finally {
      dispatch(authRequestFinished());
    }
  };

  return (
    <>
      {(logoutError || (isAuthenticated && authError)) && (
        <Alert variant="danger" className="mb-2">{logoutError ?? authError}</Alert>
      )}
      <Nav className="bottom-nav" aria-label="Основная навигация">
        <Nav.Link as={Link} to="/feed" active={feedActive} className="bottom-nav__item" disabled={disabled || authLoading}>
          <span className="nav-symbol" aria-hidden="true">▤</span><span>Лента</span>
        </Nav.Link>
        <Nav.Link as={Link} to={isAuthenticated ? '/add' : '/login'} active={addActive} className="bottom-nav__item" disabled={disabled || authLoading || !isAuthenticated} title={isAuthenticated ? 'Добавить фактор роста' : 'Доступно после входа'}>
          <span className="nav-symbol" aria-hidden="true">＋</span><span>Добавление</span>
        </Nav.Link>
        <Nav.Link as={Link} to="/tile" active={tileActive} className="bottom-nav__item" disabled={disabled || authLoading}>
          <span className="nav-symbol" aria-hidden="true">▦</span><span>Плитка</span>
        </Nav.Link>
        {IS_STATIC_DEMO ? (
          <Nav.Link as="span" active={false} className="bottom-nav__item bottom-nav__item--demo" disabled aria-disabled="true" title="GitHub Pages работает в демонстрационном режиме mock">
            <span className="nav-symbol" aria-hidden="true">◈</span><span>Mock</span>
          </Nav.Link>
        ) : isAuthenticated ? (
          <Nav.Link as="button" onClick={() => void logout()} active={false} className="bottom-nav__item" disabled={disabled || authLoading}>
            <span className="nav-symbol" aria-hidden="true">↪</span><span>{authLoading ? <Spinner animation="border" size="sm" /> : 'Выход'}</span>
          </Nav.Link>
        ) : (
          <Nav.Link as={Link} to="/login" active={loginActive} className="bottom-nav__item" disabled={disabled || authLoading}>
            <span className="nav-symbol" aria-hidden="true">↪</span><span>Вход</span>
          </Nav.Link>
        )}
      </Nav>
    </>
  );
}
