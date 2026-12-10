import {
  Bell,
  Info,
  LogOut,
  Monitor,
  Shield,
  Smartphone,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { AVATAR_COLORS } from '../data/constants';
import { api, type ApiSession } from '../lib/api';
import { cn } from '../lib/cn';
import { useApp } from '../store/AppStore';
import { useAuth } from '../store/AuthStore';

type Tab = 'profile' | 'notifications' | 'sessions' | 'about';

const TABS: Array<{ id: Tab; label: string; icon: typeof UserRound }> = [
  { id: 'profile', label: 'Профиль', icon: UserRound },
  { id: 'notifications', label: 'Уведомления', icon: Bell },
  { id: 'sessions', label: 'Сессии', icon: Shield },
  { id: 'about', label: 'О приложении', icon: Info },
];

function describeSession(session: ApiSession): {
  device: 'desktop' | 'mobile';
  title: string;
} {
  const ua = session.userAgent ?? '';

  if (/ipad/i.test(ua)) return { device: 'mobile', title: 'Safari · iPad' };
  if (/iphone/i.test(ua)) return { device: 'mobile', title: 'Safari · iPhone' };
  if (/android/i.test(ua)) return { device: 'mobile', title: 'Браузер · Android' };
  if (/edg\//i.test(ua)) return { device: 'desktop', title: 'Edge · Windows' };
  if (/firefox/i.test(ua)) return { device: 'desktop', title: 'Firefox' };
  if (/chrome/i.test(ua)) return { device: 'desktop', title: 'Chrome' };
  return { device: 'desktop', title: 'Браузер' };
}

function describeMeta(session: ApiSession): string {
  const date = new Date(session.createdAt).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${session.ip ?? 'IP неизвестен'} · ${date}`;
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cn('toggle', checked && 'toggle--on')}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle__knob" />
    </button>
  );
}

export function SettingsPage() {
  const { me, updateProfile, toast } = useApp();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('profile');
  const [name, setName] = useState(me.name);
  const [color, setColor] = useState(me.color);
  const [sessions, setSessions] = useState<ApiSession[] | null>(null);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [notifications, setNotifications] = useState({
    push: true,
    sound: true,
    calls: true,
  });

  useEffect(() => {
    setName(me.name);
    setColor(me.color);
  }, [me.name, me.color]);

  useEffect(() => {
    if (tab !== 'sessions') return;

    let active = true;
    setSessionsLoading(true);

    api
      .sessions()
      .then((items) => {
        if (active) setSessions(items);
      })
      .catch((caught: unknown) => {
        if (active) {
          toast(
            caught instanceof Error
              ? caught.message
              : 'Не удалось загрузить сессии',
            'danger',
          );
        }
      })
      .finally(() => {
        if (active) setSessionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, toast]);

  const setNotification = (
    key: keyof typeof notifications,
    value: boolean,
  ) => {
    setNotifications((prev) => ({ ...prev, [key]: value }));
    toast('Настройки уведомлений сохранены', 'success');
  };

  const revokeSession = async (sessionId: string) => {
    setRevoking(sessionId);
    try {
      await api.revokeSession(sessionId);
      setSessions((prev) =>
        prev ? prev.filter((session) => session.id !== sessionId) : prev,
      );
      toast('Сессия отозвана', 'success');
    } catch (caught) {
      toast(
        caught instanceof Error ? caught.message : 'Не удалось отозвать сессию',
        'danger',
      );
    } finally {
      setRevoking(null);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="page settings-page">
      <header className="page__head">
        <div>
          <h1>Настройки</h1>
          <p>Профиль, уведомления и безопасность</p>
        </div>
      </header>

      <div className="settings">
        <nav className="settings__nav" aria-label="Разделы настроек">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={cn(
                'settings-tab',
                tab === id && 'settings-tab--active',
              )}
              onClick={() => setTab(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="settings__content">
          {tab === 'profile' && (
            <div className="card">
              <div className="profile-preview">
                <Avatar
                  user={{ ...me, name: name || me.name, color }}
                  size={72}
                  ring
                />
                <div>
                  <h2>{name || me.name}</h2>
                  <p>{me.email}</p>
                </div>
              </div>

              <div className="field">
                <label htmlFor="settings-name">Имя</label>
                <input
                  id="settings-name"
                  className="input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                />
              </div>

              <div className="field">
                <label htmlFor="settings-email">Email</label>
                <input
                  id="settings-email"
                  className="input"
                  value={me.email ?? ''}
                  disabled
                />
              </div>

              <div className="field">
                <label>Цвет аватара</label>
                <div className="swatches">
                  {AVATAR_COLORS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={cn(
                        'swatch',
                        color === item && 'swatch--active',
                      )}
                      style={{ background: item }}
                      onClick={() => setColor(item)}
                      aria-label={`Выбрать цвет ${item}`}
                      aria-pressed={color === item}
                    />
                  ))}
                </div>
              </div>

              <div className="card__actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => updateProfile(name, color)}
                >
                  Сохранить
                </button>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="card">
              <div className="settings-row">
                <div className="settings-row__body">
                  <span>Push-уведомления</span>
                  <p>Сообщения и входящие звонки</p>
                </div>
                <Toggle
                  checked={notifications.push}
                  onChange={(value) => setNotification('push', value)}
                  label="Push-уведомления"
                />
              </div>

              <div className="settings-row">
                <div className="settings-row__body">
                  <span>Звук</span>
                  <p>Звук новых сообщений и звонков</p>
                </div>
                <Toggle
                  checked={notifications.sound}
                  onChange={(value) => setNotification('sound', value)}
                  label="Звук"
                />
              </div>

              <div className="settings-row">
                <div className="settings-row__body">
                  <span>Звонки</span>
                  <p>Показывать входящие звонки поверх вкладки</p>
                </div>
                <Toggle
                  checked={notifications.calls}
                  onChange={(value) => setNotification('calls', value)}
                  label="Звонки"
                />
              </div>
            </div>
          )}

          {tab === 'sessions' && (
            <div className="card">
              {sessionsLoading && (
                <div className="settings-row">
                  <div className="settings-row__body">
                    <span>Загружаем сессии…</span>
                  </div>
                </div>
              )}

              {!sessionsLoading && sessions?.length === 0 && (
                <div className="settings-row">
                  <div className="settings-row__body">
                    <span>Активных сессий нет</span>
                  </div>
                </div>
              )}

              {sessions?.map((session) => {
                const { device, title } = describeSession(session);

                return (
                  <div key={session.id} className="settings-row">
                    <span className="settings-row__icon">
                      {device === 'desktop' ? (
                        <Monitor size={18} />
                      ) : (
                        <Smartphone size={18} />
                      )}
                    </span>
                    <div className="settings-row__body">
                      <span>{title}</span>
                      <p>{describeMeta(session)}</p>
                    </div>
                    {session.current ? (
                      <span className="chip">это устройство</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => revokeSession(session.id)}
                        disabled={revoking === session.id}
                      >
                        {revoking === session.id ? 'Отзываем…' : 'Отозвать'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'about' && (
            <div className="card">
              <div className="about__brand">
                <span className="brand-mark">m</span>
                <div>
                  <h2>metio 0.1.0</h2>
                  <p>Спринт 1 · вход, сессии и профиль</p>
                </div>
              </div>
              <p className="muted">
                React, NestJS, SQLite, WebRTC. Голосовые звонки 1:1 — в
                Спринте 4.
              </p>
              <div className="card__actions">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => toast('Ссылка на репозиторий появится позже')}
                >
                  <Info size={16} />
                  О проекте
                </button>
              </div>
            </div>
          )}

          <div className="settings__footer">
            <button
              type="button"
              className="btn btn--danger"
              onClick={handleLogout}
            >
              <LogOut size={16} />
              Выйти из аккаунта
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() =>
                toast('Удаление аккаунта — в следующем спринте')
              }
            >
              <Trash2 size={16} />
              Удалить аккаунт
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
