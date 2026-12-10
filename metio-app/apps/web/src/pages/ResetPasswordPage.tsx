import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!token) {
      setError('В ссылке нет токена сброса.');
      return;
    }

    if (password !== confirm) {
      setError('Пароли не совпадают.');
      return;
    }

    setLoading(true);
    try {
      const result = await api.resetPassword(token, password);
      setDone(result.message);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Не удалось сменить пароль.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth auth--single">
      <main className="auth__card">
        <div className="auth__card-head">
          <h2>Новый пароль</h2>
          <p>Придумайте пароль не короче 8 символов.</p>
        </div>

        {done ? (
          <>
            <div className="auth__state auth__state--ok" role="status">
              <CheckCircle2 size={22} />
              <p>{done}</p>
            </div>
            <Link to="/login" className="btn btn--primary btn--full">
              Войти с новым паролем
            </Link>
          </>
        ) : (
          <form onSubmit={submit} className="auth__form">
            {error && (
              <div className="auth__error" role="alert">
                {error}
              </div>
            )}

            <label className="field">
              <span>Пароль</span>
              <span className="input-wrap">
                <Lock size={17} />
                <input
                  className="input input--with-icon"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Минимум 8 символов"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </span>
            </label>

            <label className="field">
              <span>Повторите пароль</span>
              <span className="input-wrap">
                <Lock size={17} />
                <input
                  className="input input--with-icon"
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  placeholder="Ещё раз"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </span>
            </label>

            <button
              type="submit"
              className="btn btn--primary btn--full"
              disabled={loading}
            >
              {loading ? 'Сохраняем…' : 'Сменить пароль'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>
        )}

        <Link to="/login" className="auth__switch">
          Вернуться ко входу
        </Link>
      </main>
    </div>
  );
}
