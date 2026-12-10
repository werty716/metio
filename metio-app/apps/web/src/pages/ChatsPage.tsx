import { MessageSquare } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChatList } from '../components/ChatList';
import { Conversation } from '../components/Conversation';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useApp } from '../store/AppStore';

export function ChatsPage() {
  const { chats, openChat } = useApp();
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const isCompact = useMediaQuery('(max-width: 1023px)');

  const active =
    chats.find((chat) => chat.id === chatId) ??
    (!isCompact ? chats[0] : undefined);

  useEffect(() => {
    if (!chatId && !isCompact && chats[0]) {
      navigate(`/chats/${chats[0].id}`, { replace: true });
    }
  }, [chatId, isCompact, chats, navigate]);

  useEffect(() => {
    if (active?.id) openChat(active.id);
  }, [active?.id, openChat]);

  useEffect(() => {
    if (chatId && !chats.some((chat) => chat.id === chatId)) {
      navigate('/chats', { replace: true });
    }
  }, [chatId, chats, navigate]);

  return (
    <div className="chats-layout">
      {(!isCompact || !chatId) && <ChatList activeId={active?.id} />}

      {active && (!isCompact || chatId) ? (
        <Conversation
          chat={active}
          onBack={isCompact ? () => navigate('/chats') : undefined}
        />
      ) : (
        !isCompact && (
          <div className="conversation conversation--empty">
            <div className="empty-chat">
              <div className="empty-chat__icon">
                <MessageSquare size={26} />
              </div>
              <h2>Выберите чат</h2>
              <p>Слева — группы и личные сообщения.</p>
            </div>
          </div>
        )
      )}
    </div>
  );
}
