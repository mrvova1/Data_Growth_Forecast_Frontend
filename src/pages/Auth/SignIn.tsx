import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { Alert, Button, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { authApi } from '@/entities/User/api/requests';
import { authRequestFailed, authRequestFinished, authRequestStarted, loginSucceeded } from '@/entities/User/model/slice';
import { useAppDispatch, useAppSelector } from '@/shared/redux/hooks';
import { IS_STATIC_DEMO } from '@/shared/config/runtime';

function getAuthError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (error.response?.status === 401) return 'Неверный логин или пароль.';
    return error.message || 'Не удалось выполнить запрос авторизации.';
  }
  return error instanceof Error ? error.message : 'Не удалось выполнить запрос авторизации.';
}

export default function SignInPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, loading, error: stateError } = useAppSelector((state) => state.user);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (IS_STATIC_DEMO) { navigate('/tile', { replace: true }); return; }
    dispatch(authRequestStarted());
    setLocalError(null);
    try {
      await authApi.login(username.trim(), password);
      const me = await authApi.me();
      dispatch(loginSucceeded({ userId: me.data.id, username: me.data.username }));
      navigate('/tile', { replace: true });
    } catch (error) {
      const message = getAuthError(error);
      dispatch(authRequestFailed(message));
      setLocalError(message);
    } finally {
      dispatch(authRequestFinished());
    }
  };

  if (IS_STATIC_DEMO) return <Alert variant="info">На GitHub Pages доступен только демонстрационный режим с mock-данными.</Alert>;
  if (isAuthenticated) return <Alert variant="success">Вы уже вошли в систему. Перейдите в плитку факторов.</Alert>;

  return (
    <section className="auth-page">
      <div className="page-heading">
        <div><div className="eyebrow">УЧЁТНАЯ ЗАПИСЬ</div><h1>Вход</h1></div>
      </div>
      <div className="form-panel">
        <div className="workflow-heading"><div><h2>Вход администратора БД</h2><p>Введите логин и пароль администратора БД</p></div></div>
        <Form onSubmit={(event) => void submit(event)}>
          <Form.Group className="mb-3">
            <Form.Label>Логин</Form.Label>
            <Form.Control autoComplete="username" value={username} onChange={(event) => setUsername(event.currentTarget.value)} required minLength={3} maxLength={50} placeholder="Введите логин" disabled={loading} />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Пароль</Form.Label>
            <Form.Control autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.currentTarget.value)} required minLength={1} maxLength={128} placeholder="Введите пароль" disabled={loading} />
          </Form.Group>
          {(localError || stateError) && <Alert variant="danger">{localError ?? stateError}</Alert>}
          <Button type="submit" className="btn-sand w-100" disabled={loading || !username.trim() || !password}>
            {loading ? 'Вход…' : 'Войти'}
          </Button>
        </Form>
        <p className="form-hint">Сессия хранится на backend в Redis. Браузер получает HttpOnly cookie `session_id`; JavaScript не читает и не записывает её.</p>
      </div>
    </section>
  );
}
