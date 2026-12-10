import { Bell, BellOff, Copy, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { participantsLabel } from '../lib/format';
import { useApp } from '../store/AppStore';
import { Avatar } from './Avatar';
import { GroupAvatar } from './GroupAvatar';
import { Modal } from './Modal';

interface GroupInfoModalProps {
  open: boolean;
  onClose: () => void;
  chatId: string;
}

export function GroupInfoModal({ open, onClose, chatId }: GroupInfoModalProps) {
  const { chats, me, muteChat, toast } = useApp();
  const navigate = useNavigate();
  const chat = chats.find((item) => item.id === chatId);

  if (!chat) return null;

  const others = chat.members.filter((member) => member.id !== me.id);
  const invite = `https://metio.app/join/${chat.id}`;

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(invite);
      toast('Ссылка скопирована', 'success');
    } catch {
      toast('Не удалось скопировать ссылку', 'danger');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="О группе"
      footer={
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Закрыть
        </button>
      }
    >
      <div className="group-info__hero">
        <GroupAvatar users={others} size={64} />
        <div>
          <h3>{chat.title}</h3>
          <p>{participantsLabel(chat.members.length)}</p>
        </div>
      </div>

      <div className="invite">
        <div>
          <span className="invite__label">Ссылка-приглашение</span>
          <code>{invite}</code>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={copyInvite}
          aria-label="Скопировать ссылку"
        >
          <Copy size={17} />
        </button>
      </div>

      <div className="section-label">Участники</div>
      <div className="member-list">
        {chat.members.map((member) => {
          const role =
            member.id === chat.ownerId
              ? 'Владелец'
              : member.id === me.id
                ? 'Вы'
                : 'Участник';
          return (
            <div key={member.id} className="member-row member-row--static">
              <Avatar user={member} size={38} />
              <span className="member-row__body">
                <span className="member-row__name">{member.name}</span>
                <span className="member-row__meta">{role}</span>
              </span>
              {member.id === me.id && <span className="chip">это вы</span>}
            </div>
          );
        })}
      </div>

      <div className="group-info__actions">
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            muteChat(chat.id, !chat.muted);
            toast(
              chat.muted ? 'Уведомления включены' : 'Уведомления отключены',
            );
          }}
        >
          {chat.muted ? <Bell size={16} /> : <BellOff size={16} />}
          {chat.muted ? 'Включить уведомления' : 'Отключить уведомления'}
        </button>
        <button
          type="button"
          className="btn btn--danger"
          onClick={() => {
            toast('Вы вышли из группы (демо)');
            onClose();
            navigate('/groups');
          }}
        >
          <LogOut size={16} />
          Выйти из группы
        </button>
      </div>
    </Modal>
  );
}
