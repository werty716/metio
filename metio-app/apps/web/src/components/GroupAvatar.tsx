import { cn } from '../lib/cn';
import { initials } from '../lib/format';
import type { User } from '../types';

const LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[0, 0]],
  2: [
    [2, 12],
    [24, 12],
  ],
  3: [
    [12, 2],
    [2, 24],
    [24, 24],
  ],
  4: [
    [2, 2],
    [24, 2],
    [2, 24],
    [24, 24],
  ],
};

interface GroupAvatarProps {
  users: User[];
  size?: number;
  className?: string;
}

export function GroupAvatar({ users, size = 44, className }: GroupAvatarProps) {
  const visible = users.slice(0, 4);
  if (visible.length === 0) return null;

  const layout = LAYOUTS[visible.length] ?? LAYOUTS[4];
  const mini = visible.length === 1 ? size : Math.round(size * 0.56);
  const scale = size / 48;

  return (
    <span
      className={cn('group-avatar', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {visible.map((user, index) => (
        <span
          key={user.id}
          className="group-avatar__item"
          style={{
            left: layout[index][0] * scale,
            top: layout[index][1] * scale,
            width: mini,
            height: mini,
            background: user.color,
            fontSize: Math.max(8, Math.round(mini * 0.36)),
          }}
        >
          {initials(user.name)}
        </span>
      ))}
    </span>
  );
}
