import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';

type State = 'loading' | 'ok' | 'error';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState<State>('loading');
  const [message, setMessage] = useState('Подтверждаем email…');
  const lastToken = useRef<string | null>(null);

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      setState('error');
      setMessage('В ссылке нет токена подтверждения.');
      return;
    }

    // StrictMode в dev вызывает эффект дважды — не дублируем запрос.
    if (lastToken.current === token) return;
    lastToken.current = token;

    api
      .verifyEmail(token)
      .then((result) => {
        setState('ok');
        setMessage(result.message);
      })
      .catch((error: unknown) => {
        setState('error');
        setMessage(
          error instanceof Error ? error.message : 'Не удалось подтвердить email.',
        );
      });
  }, [params]);

  return (
    <div className="auth auth--single">
      <main className="auth__card">
        <div className="auth__card-head">
          <h2>Подтверждение email</h2>
        </div>

        <div className={`auth__state auth__state--${state}`} role="status">
          {state === 'loading' && <Loader2 size={22} className="spin" />}
          {state === 'ok' && <CheckCircle2 size={22} />}
          {state === 'error' && <XCircle size={22} />}
          <p>{message}</p>
        </div>

        <Link to="/login" className="btn btn--primary btn--full">
          Перейти ко входу
        </Link>
      </main>
    </div>
  );
}
