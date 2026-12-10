import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserSearch } from '../hooks/useUserSearch';
import { useApp } from '../store/AppStore';
import type { User } from '../types';
import { Avatar } from './Avatar';
import { Modal } from './Modal';

interface NewChatModalProps {
  open: boolean;
  onClose: () => void;
  onCreateGroup: () => void;
  initialQuery?: string;
}

export function NewChatModal({
  open,
  onClose,
  onCreateGroup,
  initialQuery = '',
}: NewChatModalProps) {
  const { createDirectChat, toast } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [creating, setCreating] = useState(false);
  const { results, loading, error } = useUserSearch(query, open);
  const trimmed = query.trim();

  useEffect(() => {
    if (open) setQuery(initialQuery);
  }, [open, initialQuery]);

  const startChat = async (user: User) => {
    if (creating) return;
    setCreating(true);
    try {
      const chatId = await createDirectChat(user);
      onClose();
      setQuery('');
      navigate(`/chats/${chatId}`);
    } catch (caught) {
      toast(
        caught instanceof Error
          ? caught.message
          : 'Не удалось открыть чат',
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
    <Modal open={open} onClose={onClose} title="Новый чат">
      <div className="search search--compact">
        <Search size={16} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Имя или email"
          aria-label="Найти человека по имени или email"
        />
      </div>

      <button
        type="button"
        className="member-row member-row--action"
        onClick={onCreateGroup}
      >
        <span className="member-row__icon">
          <Plus size={18} />
        </span>
        <span className="member-row__body">
          <span className="member-row__name">Создать группу</span>
          <span className="member-row__meta">Несколько участников сразу</span>
        </span>
      </button>

      <div className="modal__list">
        {hint && <p className="modal__empty">{hint}</p>}
        {!hint && loading && <p className="modal__empty">Ищем…</p>}
        {!hint && !loading && error && (
          <p className="modal__empty">{error}</p>
        )}
        {!hint &&
          !loading &&
          !error &&
          results.map((user) => (
            <button
              key={user.id}
              type="button"
              className="member-row"
              onClick={() => startChat(user)}
            >
              <Avatar user={user} size={38} />
              <span className="member-row__body">
                <span className="member-row__name">{user.name}</span>
                <span className="member-row__meta">
                  {user.email ?? (user.online ? 'в сети' : 'не в сети')}
                </span>
              </span>
            </button>
          ))}
        {!hint && !loading && !error && results.length === 0 && (
          <p className="modal__empty">Никого не нашли</p>
        )}
      </div>
    </Modal>
  );
}
