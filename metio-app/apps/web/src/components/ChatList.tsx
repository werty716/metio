import { BellOff, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/cn';
import { formatChatTime } from '../lib/format';
import { useApp } from '../store/AppStore';
import type { Chat, User } from '../types';
import { Avatar } from './Avatar';
import { CreateGroupModal } from './CreateGroupModal';
import { GroupAvatar } from './GroupAvatar';
import { NewChatModal } from './NewChatModal';

function ChatRow({
  chat,
  active,
  me,
  onClick,
}: {
  chat: Chat;
  active: boolean;
  me: User;
  onClick: () => void;
}) {
  const others = chat.members.filter((member) => member.id !== me.id);
  const last = chat.lastMessage;
  const preview = last
    ? `${last.sender ? `${last.sender}: ` : ''}${last.text}`
    : 'Нет сообщений';

  return (
    <button
      type="button"
      className={cn('chat-item', active && 'chat-item--active')}
      onClick={onClick}
    >
      <span className="chat-item__avatar-wrap">
        {chat.type === 'group' ? (
          <GroupAvatar users={others} size={44} />
        ) : (
          <>
            <Avatar user={others[0] ?? me} size={44} />
            {others[0]?.online && <span className="online-dot" />}
          </>
        )}
      </span>

      <span className="chat-item__body">
        <span className="chat-item__top">
          <span className="chat-item__title">{chat.title}</span>
          <span className="chat-item__time">{formatChatTime(last?.at)}</span>
        </span>
        <span className="chat-item__bottom">
          <span className="chat-item__preview">{preview}</span>
          {chat.muted && <BellOff size={13} className="chat-item__muted" />}
          {chat.unread > 0 && (
            <span className="chat-item__unread">{chat.unread}</span>
          )}
        </span>
      </span>
    </button>
  );
}

export function ChatList({ activeId }: { activeId?: string }) {
  const { chats, me } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [peopleQuery, setPeopleQuery] = useState('');
  const [createGroupOpen, setCreateGroupOpen] = useState(false);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return chats;
    return chats.filter((chat) => {
      const inTitle = chat.title.toLowerCase().includes(search);
      const inLast = chat.lastMessage?.text.toLowerCase().includes(search);
      const inMembers = chat.members.some((member) =>
        member.name.toLowerCase().includes(search),
      );
      return inTitle || inLast || inMembers;
    });
  }, [chats, query]);

  const groups = filtered.filter((chat) => chat.type === 'group');
  const directs = filtered.filter((chat) => chat.type === 'direct');

  return (
    <section className="chat-list" aria-label="Список чатов">
      <div className="chat-list__head">
        <div className="search">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск людей и сообщений"
            aria-label="Поиск людей и сообщений"
          />
        </div>
        <button
          type="button"
          className="icon-btn icon-btn--accent"
          onClick={() => setNewChatOpen(true)}
          aria-label="Новый чат"
        >
          <Plus size={20} />
        </button>
      </div>

      <div className="chat-list__scroll">
        {groups.length > 0 && (
          <>
            <div className="section-label">Группы</div>
            {groups.map((chat) => (
              <ChatRow
                key={chat.id}
                chat={chat}
                me={me}
                active={chat.id === activeId}
                onClick={() => navigate(`/chats/${chat.id}`)}
              />
            ))}
          </>
        )}

        {directs.length > 0 && (
          <>
            <div className="section-label">Личные сообщения</div>
            {directs.map((chat) => (
              <ChatRow
                key={chat.id}
                chat={chat}
                me={me}
                active={chat.id === activeId}
                onClick={() => navigate(`/chats/${chat.id}`)}
              />
            ))}
          </>
        )}

        {filtered.length === 0 && (
          <div className="chat-list__empty">
            {chats.length === 0
              ? 'Чатов пока нет. Нажмите «+», чтобы найти человека по имени или email.'
              : 'Ничего не найдено'}
          </div>
        )}

        {query.trim().length >= 2 && (
          <button
            type="button"
            className="chat-list__find"
            onClick={() => {
              setPeopleQuery(query.trim());
              setNewChatOpen(true);
            }}
          >
            <Search size={15} />
            Найти людей по «{query.trim()}»
          </button>
        )}
      </div>

      <NewChatModal
        open={newChatOpen}
        initialQuery={peopleQuery}
        onClose={() => {
          setNewChatOpen(false);
          setPeopleQuery('');
        }}
        onCreateGroup={() => {
          setNewChatOpen(false);
          setPeopleQuery('');
          setCreateGroupOpen(true);
        }}
      />
      <CreateGroupModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
      />
    </section>
  );
}
