import { cn } from '../lib/cn';
import { initials } from '../lib/format';
import type { User } from '../types';

interface AvatarProps {
  user: User;
  size?: number;
  className?: string;
  ring?: boolean;
}

export function Avatar({ user, size = 40, className, ring = false }: AvatarProps) {
  return (
    <span
      className={cn('avatar', ring && 'avatar--ring', className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.34)),
        background: user.color,
      }}
      aria-hidden="true"
    >
      {initials(user.name)}
    </span>
  );
}
