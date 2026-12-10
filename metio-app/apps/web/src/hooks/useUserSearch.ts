import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store/AppStore';
import type { User } from '../types';

/**
 * Поиск реальных пользователей по имени или email с задержкой,
 * чтобы не дёргать API на каждое нажатие клавиши.
 */
export function useUserSearch(query: string, enabled = true) {
  const { searchPeople } = useApp();
  const [results, setResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    const id = ++requestId.current;
    const timer = window.setTimeout(() => {
      searchPeople(q)
        .then((found) => {
          if (requestId.current !== id) return;
          setResults(found);
          setError(null);
        })
        .catch((caught) => {
          if (requestId.current !== id) return;
          setResults([]);
          setError(
            caught instanceof Error
              ? caught.message
              : 'Не удалось выполнить поиск',
          );
        })
        .finally(() => {
          if (requestId.current === id) setLoading(false);
        });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query, enabled, searchPeople]);

  return { results, loading, error };
}
