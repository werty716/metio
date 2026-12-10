import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  type ApiChat,
  type ApiChatMessage,
  type ApiUser,
} from '../lib/api';
import { formatDuration } from '../lib/format';
import { useAuth } from './AuthStore';
import type {
  ActiveCall,
  CallRecord,
  Chat,
  Message,
  MessageReply,
  MessageStatus,
  ToastItem,
  User,
} from '../types';

interface AppContextValue {
  me: User;
  chats: Chat[];
  messages: Record<string, Message[]>;
  callHistory: CallRecord[];
  activeCall: ActiveCall | null;
  typingChatId: string | null;
  toasts: ToastItem[];
  searchPeople: (query: string) => Promise<User[]>;
  openChat: (chatId: string) => void;
  sendMessage: (chatId: string, text: string, replyTo?: MessageReply) => void;
  createDirectChat: (user: User) => Promise<string>;
  createGroup: (title: string, members: User[]) => Promise<string>;
  muteChat: (chatId: string, muted: boolean) => void;
  updateProfile: (name: string, color: string) => void;
  startCall: (chat: Chat) => void;
  simulateIncomingCall: () => void;
  acceptCall: () => void;
  declineCall: () => void;
  endCall: () => void;
  toast: (text: string, tone?: ToastItem['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const ONLINE_WINDOW_MS = 5 * 60_000;
const CHATS_POLL_MS = 5000;
const MESSAGES_POLL_MS = 2000;

const fallbackUser: User = {
  id: 'u-me',
  name: 'Вы',
  color: '#22D3EE',
  online: true,
};

/**
 * Пока звонки — демо, профиль берём из API. id должен совпадать с реальным
 * id пользователя, иначе чужие сообщения будут выглядеть как свои.
 */
function toUiUser(user: ApiUser | null): User {
  if (!user) return fallbackUser;
  return {
    id: user.id,
    name: user.displayName,
    email: user.email,
    color: user.avatarColor,
    online: true,
  };
}

/** Превращает реального пользователя из API в участника интерфейса. */
export function toDirectoryUser(user: ApiUser): User {
  const lastSeen = user.lastSeenAt ? new Date(user.lastSeenAt).getTime() : 0;
  return {
    id: user.id,
    name: user.displayName,
    email: user.email,
    color: user.avatarColor,
    online: lastSeen > 0 && Date.now() - lastSeen < ONLINE_WINDOW_MS,
    lastSeen: user.lastSeenAt ?? undefined,
  };
}

function toUiChat(chat: ApiChat, myId: string): Chat {
  const members: User[] = chat.members.map((member) => {
    const lastSeen = member.lastSeenAt
      ? new Date(member.lastSeenAt).getTime()
      : 0;
    return {
      id: member.userId,
      name: member.displayName,
      color: member.avatarColor,
      online: lastSeen > 0 && Date.now() - lastSeen < ONLINE_WINDOW_MS,
      lastSeen: member.lastSeenAt ?? undefined,
    };
  });

  const other = members.find((member) => member.id !== myId);
  const last = chat.lastMessage;
  const sender = last?.senderId
    ? members.find((member) => member.id === last.senderId)
    : undefined;

  return {
    id: chat.id,
    type: chat.type,
    title: chat.title ?? other?.name ?? 'Чат',
    members,
    ownerId: chat.ownerId ?? undefined,
    unread: chat.unread,
    lastMessage: last
      ? {
          sender: last.senderId === myId ? 'Вы' : sender?.name.split(' ')[0],
          text: last.body,
          at: last.createdAt,
        }
      : undefined,
  };
}

function toUiMessage(message: ApiChatMessage): Message {
  return {
    id: message.id,
    chatId: message.chatId,
    senderId: message.senderId ?? '',
    text: message.body,
    at: message.createdAt,
    status: 'sent',
    system: message.kind === 'system',
  };
}

function sortMessages(messages: Message[]): Message[] {
  return [...messages].sort((left, right) => Number(left.id) - Number(right.id));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { user: authUser, updateProfile: saveProfile } = useAuth();
  const [me, setMe] = useState<User>(() => toUiUser(authUser));
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [callHistory, setCallHistory] = useState<CallRecord[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [typingChatId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (authUser) setMe(toUiUser(authUser));
  }, [authUser]);

  const timers = useRef<number[]>([]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const timer = window.setTimeout(fn, ms);
    timers.current.push(timer);
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  const toast = useCallback(
    (text: string, tone: ToastItem['tone'] = 'default') => {
      const id = `t-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, text, tone }]);
      schedule(
        () => setToasts((prev) => prev.filter((item) => item.id !== id)),
        3400,
      );
    },
    [schedule],
  );

  const searchPeople = useCallback(async (query: string): Promise<User[]> => {
    const users = await api.searchUsers(query);
    return users.map(toDirectoryUser);
  }, []);

  const refreshChats = useCallback(async () => {
    try {
      const list = await api.chats();
      setChats((prev) =>
        list.map((chat) => {
          const ui = toUiChat(chat, me.id);
          const old = prev.find((item) => item.id === chat.id);
          return old?.muted ? { ...ui, muted: true } : ui;
        }),
      );
    } catch {
      // Сеть могла моргнуть — следующий опрос повторит попытку.
    }
  }, [me.id]);

  useEffect(() => {
    if (!authUser) return;
    void refreshChats();
    const timer = window.setInterval(() => {
      void refreshChats();
    }, CHATS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [authUser, refreshChats]);

  const mergeMessages = useCallback(
    (chatId: string, incoming: ApiChatMessage[]) => {
      if (incoming.length === 0) return;
      setMessages((prev) => {
        const current = prev[chatId] ?? [];
        const seen = new Set(current.map((message) => message.id));
        const added = incoming
          .filter((message) => !seen.has(message.id))
          .map(toUiMessage);
        if (added.length === 0) return prev;
        return { ...prev, [chatId]: sortMessages([...current, ...added]) };
      });
    },
    [],
  );

  const fetchMessages = useCallback(
    async (chatId: string) => {
      try {
        const list = await api.messages(chatId);
        mergeMessages(chatId, list);
      } catch {
        // Повторим при следующем опросе.
      }
    },
    [mergeMessages],
  );

  useEffect(() => {
    if (!activeChatId) return;
    const timer = window.setInterval(() => {
      const list = messagesRef.current[activeChatId] ?? [];
      const last = list.at(-1);
      const after = last ? Number(last.id) : undefined;
      void api
        .messages(
          activeChatId,
          after !== undefined && Number.isFinite(after) ? after : undefined,
        )
        .then((incoming) => mergeMessages(activeChatId, incoming))
        .catch(() => undefined);
    }, MESSAGES_POLL_MS);
    return () => window.clearInterval(timer);
  }, [activeChatId, mergeMessages]);

  const openChat = useCallback(
    (chatId: string) => {
      setActiveChatId(chatId);
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId ? { ...chat, unread: 0 } : chat,
        ),
      );
      void fetchMessages(chatId);
    },
    [fetchMessages],
  );

  const sendMessage = useCallback(
    (chatId: string, text: string, replyTo?: MessageReply) => {
      const body = text.trim();
      if (!body) return;

      void (async () => {
        try {
          const saved = await api.sendMessage(chatId, body);
          const message: Message = {
            ...toUiMessage(saved),
            ...(replyTo ? { replyTo } : {}),
          };

          setMessages((prev) => {
            const current = prev[chatId] ?? [];
            if (current.some((item) => item.id === message.id)) return prev;
            return {
              ...prev,
              [chatId]: sortMessages([...current, message]),
            };
          });

          setChats((prev) => {
            const next = prev.map((chat) =>
              chat.id === chatId
                ? {
                    ...chat,
                    unread: 0,
                    lastMessage: {
                      sender: 'Вы',
                      text: body,
                      at: saved.createdAt,
                    },
                  }
                : chat,
            );
            return [...next].sort(
              (left, right) =>
                new Date(right.lastMessage?.at ?? 0).getTime() -
                new Date(left.lastMessage?.at ?? 0).getTime(),
            );
          });
        } catch (caught) {
          toast(
            caught instanceof Error
              ? caught.message
              : 'Не удалось отправить сообщение',
            'danger',
          );
        }
      })();
    },
    [toast],
  );

  const createDirectChat = useCallback(
    async (user: User): Promise<string> => {
      const existing = chats.find(
        (chat) =>
          chat.type === 'direct' &&
          chat.members.some((member) => member.id === user.id),
      );
      if (existing) {
        openChat(existing.id);
        return existing.id;
      }

      const created = await api.createDirectChat(user.id);
      const chat = toUiChat(created, me.id);
      setChats((prev) => [chat, ...prev]);
      return chat.id;
    },
    [chats, me.id, openChat],
  );

  const createGroup = useCallback(
    async (title: string, members: User[]): Promise<string> => {
      const created = await api.createGroupChat(
        title,
        members.map((member) => member.id),
      );
      const chat = toUiChat(created, me.id);
      setChats((prev) => [chat, ...prev]);
      return chat.id;
    },
    [me.id],
  );

  const patchChat = useCallback((chatId: string, patch: Partial<Chat>) => {
    setChats((prev) =>
      prev.map((chat) => (chat.id === chatId ? { ...chat, ...patch } : chat)),
    );
  }, []);

  const muteChat = useCallback(
    (chatId: string, muted: boolean) => patchChat(chatId, { muted }),
    [patchChat],
  );

  const updateProfile = useCallback(
    async (name: string, color: string) => {
      const displayName = name.trim() || me.name;

      try {
        await saveProfile({ displayName, avatarColor: color });
        setMe((prev) => ({ ...prev, name: displayName, color }));
        setChats((prev) =>
          prev.map((chat) => ({
            ...chat,
            members: chat.members.map((member) =>
              member.id === me.id
                ? { ...member, name: displayName, color }
                : member,
            ),
          })),
        );
        toast('Профиль обновлён', 'success');
      } catch (caught) {
        toast(
          caught instanceof Error
            ? caught.message
            : 'Не удалось сохранить профиль',
          'danger',
        );
      }
    },
    [me.id, me.name, saveProfile, toast],
  );

  const addCallRecord = useCallback(
    (call: ActiveCall, status: CallRecord['status'], duration: number) => {
      const other = call.chat.members.find((member) => member.id !== me.id);
      if (!other) return;
      const record: CallRecord = {
        id: `call-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        chatId: call.chat.id,
        userId: other.id,
        direction: call.direction,
        status,
        at: new Date().toISOString(),
        duration,
      };
      setCallHistory((prev) => [record, ...prev]);
    },
    [me.id],
  );

  const startCall = useCallback(
    (chat: Chat) => {
      if (activeCall) {
        toast('Сначала завершите текущий звонок');
        return;
      }
      if (chat.type !== 'direct') {
        toast('Групповые звонки появятся позже');
        return;
      }
      setActiveCall({
        chat,
        direction: 'outgoing',
        phase: 'ringing',
        startedAt: Date.now(),
      });
      schedule(() => {
        setActiveCall((prev) =>
          prev && prev.direction === 'outgoing' && prev.phase === 'ringing'
            ? { ...prev, phase: 'active', startedAt: Date.now() }
            : prev,
        );
      }, 2400);
    },
    [activeCall, schedule, toast],
  );

  const simulateIncomingCall = useCallback(() => {
    if (activeCall) {
      toast('Сначала завершите текущий звонок');
      return;
    }
    const chat = chats.find((item) => item.type === 'direct');
    if (!chat) {
      toast('Нет личного чата для демо');
      return;
    }
    setActiveCall({
      chat,
      direction: 'incoming',
      phase: 'ringing',
      startedAt: Date.now(),
    });
  }, [activeCall, chats, toast]);

  const acceptCall = useCallback(() => {
    if (
      !activeCall ||
      activeCall.direction !== 'incoming' ||
      activeCall.phase !== 'ringing'
    ) {
      return;
    }
    setActiveCall({
      ...activeCall,
      phase: 'active',
      startedAt: Date.now(),
    });
    toast('Звонок принят', 'success');
  }, [activeCall, toast]);

  const declineCall = useCallback(() => {
    if (!activeCall || activeCall.phase === 'ended') return;
    addCallRecord(activeCall, 'declined', 0);
    setActiveCall(null);
    toast('Звонок отклонён');
  }, [activeCall, addCallRecord, toast]);

  const endCall = useCallback(() => {
    if (!activeCall || activeCall.phase === 'ended') return;
    const duration =
      activeCall.phase === 'active'
        ? Math.max(
            1,
            Math.round((Date.now() - activeCall.startedAt) / 1000),
          )
        : 0;
    addCallRecord(
      activeCall,
      activeCall.phase === 'active' ? 'answered' : 'missed',
      duration,
    );
    if (activeCall.phase === 'active') {
      toast(`Звонок завершён · ${formatDuration(duration)}`, 'success');
    }
    setActiveCall({ ...activeCall, phase: 'ended' });
    schedule(() => setActiveCall(null), 900);
  }, [activeCall, addCallRecord, schedule, toast]);

  const value: AppContextValue = {
    me,
    chats,
    messages,
    callHistory,
    activeCall,
    typingChatId,
    toasts,
    searchPeople,
    openChat,
    sendMessage,
    createDirectChat,
    createGroup,
    muteChat,
    updateProfile,
    startCall,
    simulateIncomingCall,
    acceptCall,
    declineCall,
    endCall,
    toast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
