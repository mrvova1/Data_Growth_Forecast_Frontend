import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AddServicePage } from './pages/AddServicePage';
import { FeedPage } from './pages/FeedPage';
import { LoginPage } from './pages/LoginPage';
import { TilePage } from './pages/TilePage';
import { useAppSelector } from './store/hooks';

function ApplicationRoutes() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/feed" replace />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/feed/:id" element={<FeedPage />} />
          <Route path="/tile" element={<TilePage />} />
          <Route path="/login" element={isAuthenticated ? <Navigate to="/tile" replace /> : <LoginPage />} />
          <Route path="/add" element={isAuthenticated ? <AddServicePage /> : <Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/feed" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}

export default function App() {
  return <ApplicationRoutes />;
}
