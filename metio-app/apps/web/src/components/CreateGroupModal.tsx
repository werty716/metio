import { Check, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserSearch } from '../hooks/useUserSearch';
import { cn } from '../lib/cn';
import { useApp } from '../store/AppStore';
import type { User } from '../types';
import { Avatar } from './Avatar';
import { Modal } from './Modal';

export function CreateGroupModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { createGroup, toast } = useApp();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<User[]>([]);
  const [creating, setCreating] = useState(false);
  const { results, loading, error } = useUserSearch(query, open);
  const trimmed = query.trim();

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setQuery('');
    setSelected([]);
    setCreating(false);
  }, [open]);

  const toggle = (user: User) => {
    setSelected((prev) =>
      prev.some((item) => item.id === user.id)
        ? prev.filter((item) => item.id !== user.id)
        : [...prev, user],
    );
  };

  const submit = async () => {
    const name = title.trim();
    if (!name || selected.length === 0 || creating) return;
    setCreating(true);
    try {
      const chatId = await createGroup(name, selected);
      toast('Группа создана', 'success');
      onClose();
      navigate(`/chats/${chatId}`);
    } catch (caught) {
      toast(
        caught instanceof Error
          ? caught.message
          : 'Не удалось создать группу',
        'danger',
      );
    } finally {
      setCreating(false);
    }
  };

  const hint =
    trimmed.length < 2
      ? 'Введите минимум 2 символа — имя или email'
      : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Создать группу"
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Отмена
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!title.trim() || selected.length === 0 || creating}
            onClick={submit}
          >
            {creating ? 'Создаём…' : 'Создать'}
          </button>
        </>
      }
    >
      <div className="field">
        <label htmlFor="group-title">Название группы</label>
        <input
          id="group-title"
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Например, Команда дизайна"
          maxLength={80}
          autoFocus
        />
      </div>

      <div className="field">
        <label>
          Участники
          <span className="field__hint">{selected.length} выбрано</span>
        </label>
        <div className="search search--compact">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Имя или email"
            aria-label="Найти людей по имени или email"
          />
        </div>
      </div>

      <div className="modal__list">
        {hint && <p className="modal__empty">{hint}</p>}
        {!hint && loading && <p className="modal__empty">Ищем…</p>}
        {!hint && !loading && error && (
          <p className="modal__empty">{error}</p>
        )}
        {!hint &&
          !loading &&
          !error &&
          results.map((user) => {
            const active = selected.some((item) => item.id === user.id);
            return (
              <button
                key={user.id}
                type="button"
                className={cn('member-row', active && 'member-row--selected')}
                onClick={() => toggle(user)}
                aria-pressed={active}
              >
                <Avatar user={user} size={38} />
                <span className="member-row__body">
                  <span className="member-row__name">{user.name}</span>
                  <span className="member-row__meta">
                    {user.email ?? (user.online ? 'в сети' : 'не в сети')}
                  </span>
                </span>
                <span className={cn('check', active && 'check--on')}>
                  {active && <Check size={14} />}
                </span>
              </button>
            );
          })}
        {!hint && !loading && !error && results.length === 0 && (
          <p className="modal__empty">Никого не нашли</p>
        )}
      </div>
    </Modal>
  );
}
