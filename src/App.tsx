import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AddServicePage } from './pages/AddServicePage';
import { FeedPage } from './pages/FeedPage';
import { LoginPage } from './pages/LoginPage';
import { TilePage } from './pages/TilePage';
import { useAppSelector } from './store/hooks';
import { IS_STATIC_DEMO } from './config/runtime';

function ApplicationRoutes() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Navigate to={'/feed'} replace />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/feed/:id" element={<FeedPage />} />
          <Route path="/tile" element={<TilePage />} />
          <Route path="/login" element={IS_STATIC_DEMO || isAuthenticated ? <Navigate to="/tile" replace /> : <LoginPage />} />
          <Route path="/add" element={!IS_STATIC_DEMO && isAuthenticated ? <AddServicePage /> : <Navigate to={IS_STATIC_DEMO ? '/tile' : '/login'} replace />} />
          <Route path="*" element={<Navigate to={'/feed'} replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}

export default function App() {
  return <ApplicationRoutes />;
}
