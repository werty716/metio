import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  UserRound,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/AuthStore';

type Mode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);

  const navigate = useNavigate();
  const { status, login, register, forgotPassword } = useAuth();

  if (status === 'authenticated') {
    return <Navigate to="/chats" replace />;
  }

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setDevLink(null);
    setPassword('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setDevLink(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/chats', { replace: true });
      } else if (mode === 'register') {
        const result = await register({
          email,
          password,
          displayName: name.trim(),
        });
        setNotice(result.message);
        setDevLink(result.devLink ?? null);
        setPassword('');
        setMode('login');
      } else {
        const result = await forgotPassword(email);
        setNotice(result.message);
        setDevLink(result.devLink ?? null);
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Не удалось выполнить запрос',
      );
    } finally {
      setLoading(false);
    }
  };

  const heading =
    mode === 'login'
      ? 'Вход в metio'
      : mode === 'register'
        ? 'Создать аккаунт'
        : 'Сброс пароля';

  const subtitle =
    mode === 'login'
      ? 'Продолжите с почтой и паролем.'
      : mode === 'register'
        ? 'Почта, имя и пароль — всё, что нужно.'
        : 'Пришлём ссылку для нового пароля.';

  return (
    <div className="auth">
      <aside className="auth__aside">
        <div className="auth__brand">
          <span className="brand-mark">m</span>
          <span>metio</span>
        </div>
        <h1>Тихий мессенджер для своих</h1>
        <p>
          Личные и групповые чаты, голосовые звонки. Без лишнего шума и
          рекламы.
        </p>
        <ul className="auth__features">
          <li>Личные и групповые чаты</li>
          <li>Голосовые звонки 1:1</li>
          <li>Уведомления и онлайн-статусы</li>
        </ul>
      </aside>

      <main className="auth__card">
        <div className="auth__card-head">
          <h2>{heading}</h2>
          <p>{subtitle}</p>
        </div>

        {notice && (
          <div className="auth__notice" role="status">
            {notice}
            {devLink && (
              <a className="auth__devlink" href={devLink}>
                Открыть письмо (dev)
              </a>
            )}
          </div>
        )}

        {error && (
          <div className="auth__error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="auth__form">
          {mode === 'register' && (
            <label className="field">
              <span>Имя</span>
              <span className="input-wrap">
                <UserRound size={17} />
                <input
                  className="input input--with-icon"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Как вас зовут"
                  autoComplete="name"
                  maxLength={80}
                  required
                />
              </span>
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <span className="input-wrap">
              <Mail size={17} />
              <input
                className="input input--with-icon"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </span>
          </label>

          {mode !== 'forgot' && (
            <label className="field">
              <span>Пароль</span>
              <span className="input-wrap">
                <Lock size={17} />
                <input
                  className="input input--with-icon"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Минимум 8 символов"
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="input-wrap__action"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword ? 'Скрыть пароль' : 'Показать пароль'
                  }
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>
          )}

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={loading}
          >
            {loading
              ? 'Подождите…'
              : mode === 'login'
                ? 'Войти'
                : mode === 'register'
                  ? 'Создать аккаунт'
                  : 'Отправить ссылку'}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <button
          type="button"
          className="auth__switch"
          onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login'
            ? 'Нет аккаунта? Создать'
            : 'Уже есть аккаунт? Войти'}
        </button>

        {mode === 'login' && (
          <button
            type="button"
            className="auth__forgot"
            onClick={() => switchMode('forgot')}
          >
            Забыли пароль?
          </button>
        )}

        {mode === 'forgot' && (
          <button
            type="button"
            className="auth__forgot"
            onClick={() => switchMode('login')}
          >
            Вернуться ко входу
          </button>
        )}

        <p className="auth__hint">
          В dev-режиме письма печатаются в лог API, а ссылка появляется здесь.
        </p>
      </main>
    </div>
  );
}
