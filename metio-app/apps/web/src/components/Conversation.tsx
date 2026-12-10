import {
  Bell,
  BellOff,
  ChevronLeft,
  Info,
  MoreHorizontal,
  Phone,
  Search,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { formatLastSeen, participantsLabel } from '../lib/format';
import { useApp } from '../store/AppStore';
import type { Chat, MessageReply } from '../types';
import { Composer } from './Composer';
import { GroupInfoModal } from './GroupInfoModal';
import { MessageList } from './MessageList';

export function Conversation({
  chat,
  onBack,
}: {
  chat: Chat;
  onBack?: () => void;
}) {
  const {
    me,
    messages,
    typingChatId,
    sendMessage,
    startCall,
    muteChat,
    toast,
  } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<MessageReply | null>(null);

  const isDirect = chat.type === 'direct';
  const other = chat.members.find((member) => member.id !== me.id);
  const subtitle = isDirect
    ? other?.online
      ? 'online'
      : `был(а) в сети ${formatLastSeen(other?.lastSeen)}`
    : participantsLabel(chat.members.length);

  const list = messages[chat.id] ?? [];

  return (
    <section className="conversation" aria-label={`Чат ${chat.title}`}>
      <header className="conversation__header">
        {onBack && (
          <button
            type="button"
            className="icon-btn conversation__back"
            onClick={onBack}
            aria-label="Назад к списку чатов"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        <div className="conversation__heading">
          <h1 className="conversation__title">{chat.title}</h1>
          <p className="conversation__sub">{subtitle}</p>
        </div>

        <div className="conversation__actions">
          {isDirect && (
            <button
              type="button"
              className="icon-btn icon-btn--accent"
              onClick={() => startCall(chat)}
              aria-label="Позвонить"
              title="Позвонить"
            >
              <Phone size={20} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn icon-btn--disabled"
            disabled
            aria-label="Видеозвонки скоро"
            title="Видеозвонки скоро"
          >
            <Video size={20} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() =>
              toast('Поиск по сообщениям — в следующем спринте')
            }
            aria-label="Поиск по сообщениям"
          >
            <Search size={20} />
          </button>

          <div className="menu-wrap">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label="Ещё"
              aria-expanded={menuOpen}
            >
              <MoreHorizontal size={20} />
            </button>

            {menuOpen && (
              <div
                className="menu"
                onMouseLeave={() => setMenuOpen(false)}
              >
                {isDirect ? (
                  <button
                    type="button"
                    className="menu__item"
                    onClick={() => {
                      toast('Профиль собеседника — позже');
                      setMenuOpen(false);
                    }}
                  >
                    <Info size={16} />
                    О собеседнике
                  </button>
                ) : (
                  <button
                    type="button"
                    className="menu__item"
                    onClick={() => {
                      setInfoOpen(true);
                      setMenuOpen(false);
                    }}
                  >
                    <Users size={16} />
                    Информация о группе
                  </button>
                )}

                <button
                  type="button"
                  className="menu__item"
                  onClick={() => {
                    muteChat(chat.id, !chat.muted);
                    toast(
                      chat.muted
                        ? 'Уведомления включены'
                        : 'Уведомления отключены',
                    );
                    setMenuOpen(false);
                  }}
                >
                  {chat.muted ? <Bell size={16} /> : <BellOff size={16} />}
                  {chat.muted
                    ? 'Включить уведомления'
                    : 'Отключить уведомления'}
                </button>

                <button
                  type="button"
                  className="menu__item"
                  onClick={() => {
                    toast('История очищена (демо)');
                    setMenuOpen(false);
                  }}
                >
                  <Trash2 size={16} />
                  Очистить историю
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="conversation__body">
        <MessageList
          messages={list}
          chat={chat}
          me={me}
          onReply={setReplyTo}
          onMore={() => toast('Действия с сообщением — позже')}
        />

        {typingChatId === chat.id && (
          <div className="typing">
            <span className="typing__dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {other?.name.split(' ')[0] ?? 'Собеседник'} печатает…
          </div>
        )}
      </div>

      <Composer
        key={chat.id}
        chatId={chat.id}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        onSend={(text) => {
          sendMessage(chat.id, text, replyTo ?? undefined);
          setReplyTo(null);
        }}
      />

      <GroupInfoModal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        chatId={chat.id}
      />
    </section>
  );
}
