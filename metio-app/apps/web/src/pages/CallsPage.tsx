import {
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Sparkles,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { cn } from '../lib/cn';
import { formatChatTime, formatDuration } from '../lib/format';
import { useApp } from '../store/AppStore';
import type { CallRecord } from '../types';

function callLabel(record: CallRecord): string {
  if (record.status === 'missed') return 'Пропущенный';
  return record.direction === 'incoming' ? 'Входящий' : 'Исходящий';
}

function CallIcon({ record }: { record: CallRecord }) {
  if (record.status === 'missed') {
    return <PhoneMissed size={14} className="call-row__icon--missed" />;
  }
  return record.direction === 'incoming' ? (
    <PhoneIncoming size={14} />
  ) : (
    <PhoneOutgoing size={14} />
  );
}

export function CallsPage() {
  const { callHistory, chats, startCall, simulateIncomingCall } = useApp();

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <h1>Звонки</h1>
          <p>История голосовых звонков 1:1</p>
        </div>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={simulateIncomingCall}
        >
          <Sparkles size={16} />
          Демо входящего
        </button>
      </header>

      <div className="page__body">
        {callHistory.length === 0 ? (
          <div className="empty-state">
            <div className="empty-chat__icon">
              <Phone size={26} />
            </div>
            <h2>Звонков пока нет</h2>
            <p>Позвоните из личного чата — история появится здесь.</p>
          </div>
        ) : (
          <div className="call-list">
            {callHistory.map((record) => {
              const chat = chats.find((item) => item.id === record.chatId);
              const user = chat?.members.find(
                (member) => member.id === record.userId,
              );
              if (!user) return null;
              return (
                <button
                  key={record.id}
                  type="button"
                  className="call-row"
                  onClick={() => {
                    if (chat) startCall(chat);
                  }}
                >
                  <Avatar user={user} size={44} />
                  <span className="call-row__body">
                    <span className="call-row__name">{user.name}</span>
                    <span
                      className={cn(
                        'call-row__meta',
                        record.status === 'missed' &&
                          'call-row__meta--missed',
                      )}
                    >
                      <CallIcon record={record} />
                      {callLabel(record)} · {formatChatTime(record.at)}
                      {record.duration > 0
                        ? ` · ${formatDuration(record.duration)}`
                        : ''}
                    </span>
                  </span>
                  <span className="call-row__action">
                    <Phone size={18} />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
