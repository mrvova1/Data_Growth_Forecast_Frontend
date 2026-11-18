import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Alert, Button, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import {
  authRequestFailed,
  authRequestFinished,
  authRequestStarted,
  loginSucceeded,
} from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';

function authError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (error.response?.status === 409) return 'Пользователь с таким логином уже существует.';
    if (error.response?.status === 401) return 'Неверный логин или пароль.';
    return error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const authStateError = useAppSelector((state) => state.auth.error);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setLocalError(null);
    dispatch(authRequestStarted());

    try {
      const normalizedUsername = username.trim();

      // Registration and login are direct Axios calls. The backend sets
      // HttpOnly session_id; the response does not contain a JWT.
      if (mode === 'register') {
        await authApi.register(normalizedUsername, password);
      }
      await authApi.login(normalizedUsername, password);

      // GET /users/me returns the newly created Redis-backed cookie session user.
      const me = await authApi.me();
      dispatch(loginSucceeded({
        userId: me.data.id,
        username: me.data.username,
        role: 'creator',
      }));
      navigate('/tile', { replace: true });
    } catch (error) {
      const message = authError(error, 'Не удалось выполнить запрос авторизации.');
      dispatch(authRequestFailed(message));
      setLocalError(message);
    } finally {
      dispatch(authRequestFinished());
      setBusy(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">УЧЁТНАЯ ЗАПИСЬ СОЗДАТЕЛЯ</div>
          <h1>{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
        </div>
      </div>
      <div className="form-panel">
        <div className="auth-switch" role="group" aria-label="Режим авторизации">
          <Button variant={mode === 'login' ? 'light' : 'outline-light'} onClick={() => setMode('login')} disabled={busy}>Вход</Button>
          <Button variant={mode === 'register' ? 'light' : 'outline-light'} onClick={() => setMode('register')} disabled={busy}>Регистрация</Button>
        </div>
        <Form onSubmit={(event) => void submit(event)}>
          <Form.Group className="mb-3">
            <Form.Label>Логин</Form.Label>
            <Form.Control autoComplete="username" value={username} onChange={(event) => setUsername(event.currentTarget.value)} required minLength={3} maxLength={50} placeholder="Введите логин" disabled={busy} />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Пароль</Form.Label>
            <Form.Control autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type="password" value={password} onChange={(event) => setPassword(event.currentTarget.value)} required minLength={6} maxLength={128} placeholder="Введите пароль" disabled={busy} />
          </Form.Group>
          {(localError || authStateError) && <Alert variant="danger">{localError ?? authStateError}</Alert>}
          <Button type="submit" className="btn-sand w-100" disabled={busy || !username.trim() || !password}>
            {busy ? 'Выполняется запрос…' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
          </Button>
        </Form>
        <p className="form-hint">Сессия хранится на backend в Redis. Браузер получает HttpOnly cookie `session_id`.</p>
      </div>
    </section>
  );
}
