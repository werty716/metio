import { MessageCircle, Phone, Settings, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../lib/cn';
import { useApp } from '../store/AppStore';

const ITEMS = [
  { to: '/chats', label: 'Чаты', icon: MessageCircle },
  { to: '/groups', label: 'Группы', icon: Users },
  { to: '/calls', label: 'Звонки', icon: Phone },
  { to: '/settings', label: 'Настройки', icon: Settings },
];

export function MobileNav() {
  const { chats } = useApp();
  const unread = chats.reduce((total, chat) => total + chat.unread, 0);

  return (
    <nav className="mobile-nav" aria-label="Мобильная навигация">
      {ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn('mobile-nav__item', isActive && 'mobile-nav__item--active')
          }
        >
          <span className="mobile-nav__icon">
            <Icon size={21} strokeWidth={1.9} />
            {to === '/chats' && unread > 0 && (
              <span className="mobile-nav__badge">{unread}</span>
            )}
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
