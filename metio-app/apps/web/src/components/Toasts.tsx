import { Info } from 'lucide-react';
import { cn } from '../lib/cn';
import { useApp } from '../store/AppStore';

export function Toasts() {
  const { toasts } = useApp();

  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn('toast', toast.tone && `toast--${toast.tone}`)}
        >
          <Info size={16} />
          <span>{toast.text}</span>
        </div>
      ))}
    </div>
  );
}
