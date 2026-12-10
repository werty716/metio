import {
  AlertCircle,
  Check,
  CheckCheck,
  Clock,
  MessageSquare,
  MoreHorizontal,
  Reply,
} from 'lucide-react';
import { Fragment, useEffect, useRef } from 'react';
import { cn } from '../lib/cn';
import { formatTime } from '../lib/format';
import type {
  Chat,
  Message,
  MessageReply,
  MessageStatus,
  User,
} from '../types';
import { Avatar } from './Avatar';

function dateLabel(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return 'Сегодня';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Вчера';
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

function StatusIcon({ status }: { status?: MessageStatus }) {
  if (!status) return null;
  if (status === 'sending') {
    return <Clock size={13} className="msg__status" />;
  }
  if (status === 'sent') {
    return <Check size={13} className="msg__status" />;
  }
  if (status === 'delivered') {
    return <CheckCheck size={13} className="msg__status" />;
  }
  if (status === 'read') {
    return <CheckCheck size={13} className="msg__status msg__status--read" />;
  }
  return (
    <AlertCircle size={13} className="msg__status msg__status--failed" />
  );
}

function MessageRow({
  message,
  chat,
  me,
  continuation,
  onReply,
  onMore,
}: {
  message: Message;
  chat: Chat;
  me: User;
  continuation: boolean;
  onReply: (reply: MessageReply) => void;
  onMore: () => void;
}) {
  const sender =
    chat.members.find((member) => member.id === message.senderId) ?? me;
  const own = message.senderId === me.id;
  const name = own ? 'Вы' : sender.name.split(' ')[0];

  return (
    <div
      className={cn(
        'msg',
        own && 'msg--own',
        continuation && 'msg--continuation',
      )}
    >
      {!own && <Avatar user={sender} size={40} className="msg__avatar" />}

      <div className="msg__content">
        <div className="msg__meta">
          <span className="msg__name">{name}</span>
          <span className="msg__time">{formatTime(message.at)}</span>
          {own && <StatusIcon status={message.status} />}
        </div>
        <div className="msg__bubble">
          {message.replyTo && (
            <div className="msg__reply">
              <span>{message.replyTo.name}</span>
              <p>{message.replyTo.text}</p>
            </div>
          )}
          <span>{message.text}</span>
        </div>
      </div>

      <div className="msg__actions">
        <button
          type="button"
          className="icon-btn icon-btn--tiny"
          onClick={() => onReply({ name, text: message.text })}
          aria-label="Ответить"
        >
          <Reply size={15} />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn--tiny"
          onClick={onMore}
          aria-label="Действия с сообщением"
        >
          <MoreHorizontal size={15} />
        </button>
      </div>
    </div>
  );
}

export function MessageList({
  messages,
  chat,
  me,
  onReply,
  onMore,
}: {
  messages: Message[];
  chat: Chat;
  me: User;
  onReply: (reply: MessageReply) => void;
  onMore: () => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div className="messages">
        <div className="empty-chat">
          <div className="empty-chat__icon">
            <MessageSquare size={26} />
          </div>
          <h2>Пока тихо</h2>
          <p>Напишите первое сообщение — и здесь станет тепло.</p>
        </div>
      </div>
    );
  }

  let lastDate = '';

  return (
    <div className="messages">
      <div className="messages__inner">
        {messages.map((message, index) => {
          const date = new Date(message.at).toDateString();
          const showDate = date !== lastDate;
          lastDate = date;

          const previous = messages[index - 1];
          const continuation =
            !message.system &&
            !!previous &&
            !previous.system &&
            previous.senderId === message.senderId &&
            new Date(message.at).getTime() -
              new Date(previous.at).getTime() <
              5 * 60_000;

          return (
            <Fragment key={message.id}>
              {showDate && (
                <div className="date-divider">{dateLabel(message.at)}</div>
              )}
              {message.system ? (
                <div className="system-msg">{message.text}</div>
              ) : (
                <MessageRow
                  message={message}
                  chat={chat}
                  me={me}
                  continuation={continuation}
                  onReply={onReply}
                  onMore={onMore}
                />
              )}
            </Fragment>
          );
        })}
        <div ref={endRef} />
      </div>
    </div>
  );
}
