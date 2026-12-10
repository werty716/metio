import { MessageCircle, MoreHorizontal, Phone, Settings, Users } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { cn } from '../lib/cn';
import { useApp } from '../store/AppStore';
import { Avatar } from './Avatar';

const NAV_ITEMS = [
  { to: '/chats', label: 'Чаты', icon: MessageCircle },
  { to: '/groups', label: 'Группы', icon: Users },
  { to: '/calls', label: 'Звонки', icon: Phone },
];

export function Rail() {
  const { me, chats, toast } = useApp();
  const navigate = useNavigate();
  const unread = chats.reduce((total, chat) => total + chat.unread, 0);

  return (
    <aside className="rail">
      <button
        type="button"
        className="rail__profile"
        onClick={() => navigate('/settings')}
        aria-label="Профиль и настройки"
      >
        <Avatar user={me} size={56} ring />
        <span className="rail__name">{me.name.split(' ')[0]}</span>
      </button>

      <nav className="rail__nav" aria-label="Основная навигация">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            aria-label={label}
            className={({ isActive }) =>
              cn('nav-item', isActive && 'nav-item--active')
            }
          >
            <Icon size={20} strokeWidth={1.9} />
            <span>{label}</span>
            {to === '/chats' && unread > 0 && (
              <span className="nav-item__badge">{unread}</span>
            )}
          </NavLink>
        ))}

        <button
          type="button"
          className="nav-item nav-item--button"
          onClick={() => toast('Раздел «Ещё» появится позже')}
          aria-label="Ещё"
        >
          <MoreHorizontal size={20} strokeWidth={1.9} />
          <span>Ещё</span>
        </button>
      </nav>

      <div className="rail__spacer" />

      <NavLink
        to="/settings"
        aria-label="Настройки"
        className={({ isActive }) =>
          cn('nav-item', isActive && 'nav-item--active')
        }
      >
        <Settings size={20} strokeWidth={1.9} />
        <span>Настройки</span>
      </NavLink>
    </aside>
  );
}
