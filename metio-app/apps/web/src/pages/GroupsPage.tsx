import { Plus, Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreateGroupModal } from '../components/CreateGroupModal';
import { GroupAvatar } from '../components/GroupAvatar';
import { formatChatTime, participantsLabel } from '../lib/format';
import { useApp } from '../store/AppStore';

export function GroupsPage() {
  const { chats, me } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const groups = chats.filter((chat) => chat.type === 'group');
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return groups;
    return groups.filter((group) =>
      group.title.toLowerCase().includes(search),
    );
  }, [groups, query]);

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <h1>Группы</h1>
          <p>Общие чаты для команд и друзей</p>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={18} />
          Создать группу
        </button>
      </header>

      <div className="page__toolbar">
        <div className="search search--wide">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск групп"
            aria-label="Поиск групп"
          />
        </div>
      </div>

      <div className="page__body">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-chat__icon">
              <Users size={26} />
            </div>
            <h2>Групп пока нет</h2>
            <p>Создайте первую группу и позовите участников.</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setCreateOpen(true)}
            >
              <Plus size={18} />
              Создать группу
            </button>
          </div>
        ) : (
          <div className="group-grid">
            {filtered.map((group) => {
              const others = group.members.filter(
                (member) => member.id !== me.id,
              );
              return (
                <button
                  key={group.id}
                  type="button"
                  className="group-card"
                  onClick={() => navigate(`/chats/${group.id}`)}
                >
                  <GroupAvatar users={others} size={56} />
                  <span className="group-card__body">
                    <span className="group-card__top">
                      <span className="group-card__title">{group.title}</span>
                      {group.unread > 0 && (
                        <span className="chat-item__unread">
                          {group.unread}
                        </span>
                      )}
                    </span>
                    <span className="group-card__meta">
                      {participantsLabel(group.members.length)}
                      {group.lastMessage
                        ? ` · ${formatChatTime(group.lastMessage.at)}`
                        : ''}
                    </span>
                    <span className="group-card__preview">
                      {group.lastMessage?.sender
                        ? `${group.lastMessage.sender}: `
                        : ''}
                      {group.lastMessage?.text ?? 'Нет сообщений'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <CreateGroupModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}
